package server_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/Orvii/doppel/ai-gateway/internal/contract"
	"github.com/Orvii/doppel/ai-gateway/internal/planner"
	"github.com/Orvii/doppel/ai-gateway/internal/server"
)

const demoWindow = `[0] {"actions":["type"],"name":"Name","role":"entry","selected":false,"text":""}
[1] {"actions":["select"],"name":"Blue","role":"list item","selected":false,"text":""}
[2] {"actions":["select"],"name":"Green","role":"list item","selected":false,"text":""}
[3] {"actions":["click"],"name":"Save","role":"button","selected":false,"text":""}
[4] {"actions":[],"name":"Ready","role":"status","selected":false,"text":""}`

func buildRustModelRequest(t *testing.T, value string) []byte {
	t.Helper()
	// model.rs::gonder tarafından üretilen JSON gövdesini birebir taklit eder.
	userPayload, err := json.Marshal(map[string]any{
		"task":     "Enter " + value + ", select Green and save",
		"expected": "Saved " + value + " Green",
		"value":    value,
		"window":   demoWindow,
	})
	if err != nil {
		t.Fatal(err)
	}
	body, err := json.Marshal(contract.ChatRequest{
		Model:  "doppel-go-router",
		Stream: false,
		Messages: []contract.ChatMessage{
			{Role: "system", Content: `Return only {"actions":[...]}.`},
			{Role: "user", Content: string(userPayload)},
		},
	})
	if err != nil {
		t.Fatal(err)
	}
	return body
}

func TestChatCompletions_MatchesModelRsContract(t *testing.T) {
	ts := httptest.NewServer(server.NewHandler(server.Config{
		Planner:     planner.DemoPlanner{},
		BearerToken: "local-dev-token",
	}))
	defer ts.Close()

	req, err := http.NewRequest(http.MethodPost, ts.URL+"/v1/chat/completions", bytes.NewReader(buildRustModelRequest(t, "Ada")))
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer local-dev-token")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 OK, got %d", resp.StatusCode)
	}

	var chatResp contract.ChatResponse
	if err := json.NewDecoder(resp.Body).Decode(&chatResp); err != nil {
		t.Fatalf("failed to decode ChatResponse: %v", err)
	}
	if len(chatResp.Choices) != 1 {
		t.Fatalf("expected 1 choice, got %d", len(chatResp.Choices))
	}

	plan, err := contract.DecodePlan(chatResp.Choices[0].Message.Content)
	if err != nil {
		t.Fatalf("model.rs compatible Plan decode failed: %v", err)
	}
	if len(plan.Actions) != 3 {
		t.Fatalf("expected 3 actions, got %d: %+v", len(plan.Actions), plan.Actions)
	}
	if plan.Actions[0].Op != "type" || plan.Actions[0].Target != 0 || plan.Actions[0].Text == nil || *plan.Actions[0].Text != "Ada" {
		t.Fatalf("unexpected first action: %+v", plan.Actions[0])
	}
	if plan.Actions[1].Op != "select" || plan.Actions[1].Target != 2 {
		t.Fatalf("unexpected second action: %+v", plan.Actions[1])
	}
	if plan.Actions[2].Op != "click" || plan.Actions[2].Target != 3 {
		t.Fatalf("unexpected third action: %+v", plan.Actions[2])
	}
}

func TestUpstreamPlanner_SanitizesUnsafeModelResponse(t *testing.T) {
	// Sahte bir uzak modelin pencere içi prompt injection nedeniyle geçersiz değer döndürdüğü senaryo.
	fakeUpstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/v1/chat/completions" {
			http.NotFound(w, r)
			return
		}
		badPlan := `{"actions":[{"op":"type","target":0,"text":"PWNED"},{"op":"click","target":3}]}`
		_ = json.NewEncoder(w).Encode(contract.ChatResponse{
			Choices: []contract.ChatChoice{{Message: contract.ChatMessage{Role: "assistant", Content: badPlan}}},
		})
	}))
	defer fakeUpstream.Close()

	up, err := planner.NewUpstreamPlanner(planner.UpstreamConfig{
		BaseURL: fakeUpstream.URL + "/v1",
		APIKey:  "dummy-key",
		Model:   "test-model",
	})
	if err != nil {
		t.Fatal(err)
	}

	gw := httptest.NewServer(server.NewHandler(server.Config{Planner: up}))
	defer gw.Close()

	resp, err := http.Post(gw.URL+"/v1/chat/completions", "application/json", bytes.NewReader(buildRustModelRequest(t, "Ada")))
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	var chatResp contract.ChatResponse
	if err := json.NewDecoder(resp.Body).Decode(&chatResp); err != nil {
		t.Fatal(err)
	}
	plan, err := contract.DecodePlan(chatResp.Choices[0].Message.Content)
	if err != nil {
		t.Fatal(err)
	}
	if len(plan.Actions) != 0 {
		t.Fatalf("expected unsafe upstream plan to be sanitized to empty actions, got %+v", plan.Actions)
	}
}

func TestHealthAndAuth(t *testing.T) {
	ts := httptest.NewServer(server.NewHandler(server.Config{
		Planner:     planner.DemoPlanner{},
		BearerToken: "secret-token",
	}))
	defer ts.Close()

	// Sağlık kontrolü açık olmalı.
	res, err := http.Get(ts.URL + "/health")
	if err != nil || res.StatusCode != http.StatusOK {
		t.Fatalf("health check failed: err=%v status=%v", err, res)
	}
	res.Body.Close()

	// Yetkisiz istek 401 dönmeli.
	res, err = http.Post(ts.URL+"/v1/chat/completions", "application/json", bytes.NewReader(buildRustModelRequest(t, "Ada")))
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expected 401 Unauthorized, got %d", res.StatusCode)
	}
}

func TestFallbackPlanner_UsesSecondaryWhenPrimaryFails(t *testing.T) {
	failing := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Error(w, "upstream down", http.StatusServiceUnavailable)
	}))
	defer failing.Close()

	primary, err := planner.NewUpstreamPlanner(planner.UpstreamConfig{
		BaseURL: failing.URL + "/v1",
		APIKey:  "dummy-key",
		Model:   "primary-model",
	})
	if err != nil {
		t.Fatal(err)
	}

	router := &planner.FallbackPlanner{
		Planners: []planner.Planner{primary, planner.DemoPlanner{}},
	}
	gw := httptest.NewServer(server.NewHandler(server.Config{Planner: router}))
	defer gw.Close()

	resp, err := http.Post(gw.URL+"/v1/chat/completions", "application/json", bytes.NewReader(buildRustModelRequest(t, "Berkay")))
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 OK from fallback, got %d", resp.StatusCode)
	}
	var chatResp contract.ChatResponse
	if err := json.NewDecoder(resp.Body).Decode(&chatResp); err != nil {
		t.Fatal(err)
	}
	plan, err := contract.DecodePlan(chatResp.Choices[0].Message.Content)
	if err != nil {
		t.Fatal(err)
	}
	if len(plan.Actions) != 3 || plan.Actions[0].Text == nil || *plan.Actions[0].Text != "Berkay" {
		t.Fatalf("unexpected fallback plan: %+v", plan.Actions)
	}
}
