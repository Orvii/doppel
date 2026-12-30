// Package contract, Rust tarafındaki tur.rs, oturum.rs ve model.rs sözleşmelerini Go içinde birebir modeller.
package contract

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"unicode/utf8"
)

const (
	MaxActions     = 4
	MaxTextRunes   = 1000
	MaxWindowRunes = 24000
	MaxResponseLen = 512000
)

// ChatRequest, model.rs tarafından POST /v1/chat/completions adresine gönderilen isteği temsil eder.
type ChatRequest struct {
	Model    string        `json:"model"`
	Stream   bool          `json:"stream"`
	Messages []ChatMessage `json:"messages"`
}

// ChatMessage, OpenAI uyumlu tek bir rol/içerik mesajıdır.
type ChatMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

// ChatResponse, model.rs'nin beklediği yanıt zarfıdır.
type ChatResponse struct {
	Choices []ChatChoice `json:"choices"`
}

// ChatChoice, choices dizisindeki tek yanıt öğesidir.
type ChatChoice struct {
	Message ChatMessage `json:"message"`
}

// TaskPayload, model.rs'nin user mesajı içine JSON dizesi olarak koyduğu görev verisidir.
type TaskPayload struct {
	Task     string  `json:"task"`
	Expected string  `json:"expected"`
	Value    *string `json:"value"`
	Window   string  `json:"window"`
}

// WindowRow, tur.rs içindeki metin() çıktısının ayrıştırılmış bir satırıdır.
type WindowRow struct {
	Index    int      `json:"-"`
	Depth    int      `json:"-"`
	Role     string   `json:"role"`
	Name     string   `json:"name"`
	Text     string   `json:"text"`
	Selected bool     `json:"selected"`
	Actions  []string `json:"actions"`
}

// Supports, satırın verilen eylem türünü destekleyip desteklemediğini döndürür.
func (r WindowRow) Supports(op string) bool {
	for _, a := range r.Actions {
		if a == op {
			return true
		}
	}
	return false
}

// Action, tur.rs içindeki Action enum'unun (deny_unknown_fields) Go karşılığıdır.
type Action struct {
	Op     string  `json:"op"`
	Target int     `json:"target"`
	Text   *string `json:"text,omitempty"`
}

// Plan, model.rs içindeki Plan yapısının Go karşılığıdır.
type Plan struct {
	Actions []Action `json:"actions"`
}

// ParseTaskPayload, ChatRequest içindeki son user mesajından Doppel görev verisini çıkarır.
func ParseTaskPayload(req ChatRequest) (TaskPayload, error) {
	if req.Stream {
		return TaskPayload{}, errors.New("streaming is not supported")
	}
	for i := len(req.Messages) - 1; i >= 0; i-- {
		if req.Messages[i].Role == "user" {
			var payload TaskPayload
			dec := json.NewDecoder(strings.NewReader(req.Messages[i].Content))
			dec.DisallowUnknownFields()
			if err := dec.Decode(&payload); err != nil {
				return TaskPayload{}, fmt.Errorf("invalid task payload: %w", err)
			}
			if utf8.RuneCountInString(payload.Window) > MaxWindowRunes {
				return TaskPayload{}, errors.New("window text too large")
			}
			return payload, nil
		}
	}
	return TaskPayload{}, errors.New("missing user message")
}

// ParseWindowRows, tur.rs::metin çıktısındaki numaralı satırları ayrıştırır.
func ParseWindowRows(windowText string) ([]WindowRow, error) {
	trimmed := strings.TrimSpace(windowText)
	if trimmed == "" {
		return nil, nil
	}
	lines := strings.Split(windowText, "\n")
	rows := make([]WindowRow, 0, len(lines))
	for _, line := range lines {
		if strings.TrimSpace(line) == "" {
			continue
		}
		leadingSpaces := len(line) - len(strings.TrimLeft(line, " "))
		rest := line[leadingSpaces:]
		if !strings.HasPrefix(rest, "[") {
			return nil, fmt.Errorf("invalid window row format")
		}
		closeIdx := strings.Index(rest, "] ")
		if closeIdx <= 1 {
			return nil, fmt.Errorf("invalid window row index")
		}
		idx, err := strconv.Atoi(rest[1:closeIdx])
		if err != nil || idx != len(rows) {
			return nil, fmt.Errorf("unexpected window row index")
		}
		var row WindowRow
		if err := json.Unmarshal([]byte(rest[closeIdx+2:]), &row); err != nil {
			return nil, fmt.Errorf("invalid window row json at %d: %w", idx, err)
		}
		row.Index = idx
		row.Depth = leadingSpaces / 2
		rows = append(rows, row)
	}
	return rows, nil
}

// DecodePlan, model çıktısından gelen JSON dizesini katı biçimde Plan'a çözer.
func DecodePlan(raw string) (Plan, error) {
	clean := strings.TrimSpace(raw)
	if strings.HasPrefix(clean, "```") {
		clean = strings.TrimPrefix(clean, "```json")
		clean = strings.TrimPrefix(clean, "```")
		clean = strings.TrimSuffix(clean, "```")
		clean = strings.TrimSpace(clean)
	}
	var plan Plan
	dec := json.NewDecoder(bytes.NewReader([]byte(clean)))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&plan); err != nil {
		return Plan{}, fmt.Errorf("invalid plan json: %w", err)
	}
	if plan.Actions == nil {
		plan.Actions = []Action{}
	}
	return plan, nil
}

// ValidatePlan, oturum.rs ve tur.rs kurallarını (1-4 hedef, benzersiz hedef, geçerli eylem ve değer) doğrular.
// Boş plan ({"actions":[]}) belirsizlik durumunda geçerlidir.
func ValidatePlan(plan Plan, rows []WindowRow, value *string) error {
	if len(plan.Actions) == 0 {
		return nil
	}
	if len(plan.Actions) > MaxActions {
		return fmt.Errorf("too many actions: %d (max %d)", len(plan.Actions), MaxActions)
	}
	seenTargets := make(map[int]struct{}, len(plan.Actions))
	typedValue := false

	for _, act := range plan.Actions {
		if act.Target < 0 || act.Target >= len(rows) {
			return fmt.Errorf("unknown target %d", act.Target)
		}
		if _, dup := seenTargets[act.Target]; dup {
			return fmt.Errorf("repeated target %d", act.Target)
		}
		seenTargets[act.Target] = struct{}{}

		switch act.Op {
		case "click", "select":
			if act.Text != nil {
				return fmt.Errorf("action %s must not include text", act.Op)
			}
		case "type":
			if act.Text == nil {
				return errors.New("type action requires text")
			}
			txt := *act.Text
			if txt == "" || utf8.RuneCountInString(txt) > MaxTextRunes || strings.ContainsRune(txt, '\x00') {
				return errors.New("invalid text in type action")
			}
			if value != nil && txt != *value {
				return errors.New("typed text must match workflow value")
			}
			typedValue = true
		default:
			return fmt.Errorf("unsupported action op: %s", act.Op)
		}

		if !rows[act.Target].Supports(act.Op) {
			return fmt.Errorf("target %d does not support %s", act.Target, act.Op)
		}
	}

	if value != nil && !typedValue {
		return errors.New("workflow value provided but no type action planned")
	}
	return nil
}

// EncodeChatResponse, Plan'ı model.rs'nin beklediği OpenAI uyumlu yanıta dönüştürür.
func EncodeChatResponse(plan Plan) ([]byte, error) {
	if plan.Actions == nil {
		plan.Actions = []Action{}
	}
	planBytes, err := json.Marshal(plan)
	if err != nil {
		return nil, err
	}
	resp := ChatResponse{
		Choices: []ChatChoice{
			{
				Message: ChatMessage{
					Role:    "assistant",
					Content: string(planBytes),
				},
			},
		},
	}
	out, err := json.Marshal(resp)
	if err != nil {
		return nil, err
	}
	if len(out) > MaxResponseLen {
		return nil, errors.New("encoded response exceeds 512KB limit")
	}
	return out, nil
}
