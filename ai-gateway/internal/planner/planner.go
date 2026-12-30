// Package planner, Doppel isteklerini yerel kural tabanlı planlayıcıya veya uzak OpenAI uyumlu sağlayıcıya yönlendirir.
package planner

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/Orvii/doppel/ai-gateway/internal/contract"
)

// Planner, bir Doppel görevinden doğrulanabilir eylem planı üretir.
type Planner interface {
	Mode() string
	Plan(ctx context.Context, req contract.ChatRequest, payload contract.TaskPayload, rows []contract.WindowRow) (contract.Plan, error)
}

// DemoPlanner, çevrimdışı uyumluluk testi ve Doppel demo formu için deterministik plan üretir.
type DemoPlanner struct{}

func (DemoPlanner) Mode() string { return "demo" }

func (DemoPlanner) Plan(_ context.Context, _ contract.ChatRequest, payload contract.TaskPayload, rows []contract.WindowRow) (contract.Plan, error) {
	taskLower := strings.ToLower(payload.Task)
	actions := make([]contract.Action, 0, contract.MaxActions)

	// 1) Görevde değer varsa ilk yazılabilir alana yaz.
	if payload.Value != nil {
		for _, r := range rows {
			if r.Supports("type") {
				val := *payload.Value
				actions = append(actions, contract.Action{
					Op:     "type",
					Target: r.Index,
					Text:   &val,
				})
				break
			}
		}
	}

	// 2) Görev metninde adı geçen seçilebilir öğeyi seç.
	for _, r := range rows {
		if r.Supports("select") && r.Name != "" && strings.Contains(taskLower, strings.ToLower(r.Name)) {
			actions = append(actions, contract.Action{
				Op:     "select",
				Target: r.Index,
			})
			break
		}
	}

	// 3) Görev metninde adı geçen tıklanabilir düğmeye tıkla.
	for _, r := range rows {
		if r.Supports("click") && r.Name != "" && strings.Contains(taskLower, strings.ToLower(r.Name)) {
			actions = append(actions, contract.Action{
				Op:     "click",
				Target: r.Index,
			})
			break
		}
	}

	plan := contract.Plan{Actions: actions}
	if err := contract.ValidatePlan(plan, rows, payload.Value); err != nil {
		return contract.Plan{Actions: []contract.Action{}}, nil
	}
	return plan, nil
}

// UpstreamConfig, uzak OpenAI uyumlu sağlayıcı (OpenAI, Gemini, Ollama vb.) ayarlarıdır.
type UpstreamConfig struct {
	BaseURL string
	APIKey  string
	Model   string
	Timeout time.Duration
}

// UpstreamPlanner, isteği uzak sağlayıcıya iletir ve dönen planı Doppel sözleşmesine göre doğrular.
type UpstreamPlanner struct {
	cfg    UpstreamConfig
	client *http.Client
}

// NewUpstreamPlanner, yönlendirmesiz ve zaman aşımına sahip bir sağlayıcı istemcisi oluşturur.
func NewUpstreamPlanner(cfg UpstreamConfig) (*UpstreamPlanner, error) {
	base := strings.TrimRight(strings.TrimSpace(cfg.BaseURL), "/")
	if base == "" {
		return nil, errors.New("upstream base URL is required")
	}
	if cfg.Timeout <= 0 {
		cfg.Timeout = 30 * time.Second
	}
	cfg.BaseURL = base
	return &UpstreamPlanner{
		cfg: cfg,
		client: &http.Client{
			Timeout: cfg.Timeout,
			CheckRedirect: func(*http.Request, []*http.Request) error {
				return http.ErrUseLastResponse
			},
		},
	}, nil
}

func (u *UpstreamPlanner) Mode() string { return "upstream" }

func (u *UpstreamPlanner) Plan(ctx context.Context, req contract.ChatRequest, payload contract.TaskPayload, rows []contract.WindowRow) (contract.Plan, error) {
	forwardReq := req
	forwardReq.Stream = false
	if u.cfg.Model != "" {
		forwardReq.Model = u.cfg.Model
	}

	body, err := json.Marshal(forwardReq)
	if err != nil {
		return contract.Plan{}, err
	}

	endpoint := u.cfg.BaseURL + "/chat/completions"
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(body))
	if err != nil {
		return contract.Plan{}, err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	if u.cfg.APIKey != "" {
		httpReq.Header.Set("Authorization", "Bearer "+u.cfg.APIKey)
	}

	resp, err := u.client.Do(httpReq)
	if err != nil {
		return contract.Plan{}, fmt.Errorf("upstream unavailable: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return contract.Plan{}, fmt.Errorf("upstream returned status %d", resp.StatusCode)
	}

	limited := io.LimitReader(resp.Body, contract.MaxResponseLen+1)
	rawResp, err := io.ReadAll(limited)
	if err != nil {
		return contract.Plan{}, err
	}
	if len(rawResp) > contract.MaxResponseLen {
		return contract.Plan{}, errors.New("upstream response too large")
	}

	var chatResp contract.ChatResponse
	if err := json.Unmarshal(rawResp, &chatResp); err != nil {
		return contract.Plan{}, fmt.Errorf("invalid upstream json: %w", err)
	}
	if len(chatResp.Choices) == 0 {
		return contract.Plan{Actions: []contract.Action{}}, nil
	}

	plan, err := contract.DecodePlan(chatResp.Choices[0].Message.Content)
	if err != nil {
		// Model bozuk JSON döndürdüyse güvensiz adım yerine boş plan dön.
		return contract.Plan{Actions: []contract.Action{}}, nil
	}
	if err := contract.ValidatePlan(plan, rows, payload.Value); err != nil {
		// Prompt injection veya geçersiz hedef/değer durumunda boş planla güvenli dur.
		return contract.Plan{Actions: []contract.Action{}}, nil
	}
	return plan, nil
}

// FallbackPlanner, birincil sağlayıcı erişilemez olduğunda sıradaki yedek sağlayıcıya geçer.
type FallbackPlanner struct {
	Planners []Planner
}

func (f *FallbackPlanner) Mode() string {
	modes := make([]string, 0, len(f.Planners))
	for _, p := range f.Planners {
		modes = append(modes, p.Mode())
	}
	return strings.Join(modes, "+")
}

func (f *FallbackPlanner) Plan(ctx context.Context, req contract.ChatRequest, payload contract.TaskPayload, rows []contract.WindowRow) (contract.Plan, error) {
	var lastErr error
	for _, p := range f.Planners {
		plan, err := p.Plan(ctx, req, payload, rows)
		if err == nil {
			return plan, nil
		}
		lastErr = err
	}
	if lastErr == nil {
		return contract.Plan{Actions: []contract.Action{}}, nil
	}
	return contract.Plan{}, lastErr
}
