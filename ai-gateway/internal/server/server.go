// Package server, Doppel model.rs istemcisinin bağlandığı yerel HTTP geçidini sunar.
package server

import (
	"crypto/subtle"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/Orvii/doppel/ai-gateway/internal/contract"
	"github.com/Orvii/doppel/ai-gateway/internal/planner"
)

const maxRequestBodyBytes = 256 * 1024

// Config, yerel HTTP geçidi ayarlarıdır.
type Config struct {
	Planner     planner.Planner
	BearerToken string
}

// NewHandler, GET /health ve POST /v1/chat/completions uçlarını sağlayan HTTP işleyicisini döndürür.
func NewHandler(cfg Config) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{
			"status": "ok",
			"mode":   cfg.Planner.Mode(),
		})
	})

	mux.HandleFunc("/v1/chat/completions", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		if !authorized(r.Header.Get("Authorization"), cfg.BearerToken) {
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}

		r.Body = http.MaxBytesReader(w, r.Body, maxRequestBodyBytes)
		var req contract.ChatRequest
		dec := json.NewDecoder(r.Body)
		if err := dec.Decode(&req); err != nil {
			http.Error(w, "invalid request json", http.StatusBadRequest)
			return
		}

		payload, err := contract.ParseTaskPayload(req)
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		rows, err := contract.ParseWindowRows(payload.Window)
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		plan, err := cfg.Planner.Plan(r.Context(), req, payload, rows)
		if err != nil {
			http.Error(w, "planning failed", http.StatusBadGateway)
			return
		}

		if err := contract.ValidatePlan(plan, rows, payload.Value); err != nil {
			plan = contract.Plan{Actions: []contract.Action{}}
		}

		out, err := contract.EncodeChatResponse(plan)
		if err != nil {
			http.Error(w, "response encoding failed", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(out)
	})
	return mux
}

func authorized(header, expected string) bool {
	if expected == "" {
		return true
	}
	const prefix = "Bearer "
	if !strings.HasPrefix(header, prefix) {
		return false
	}
	got := header[len(prefix):]
	return subtle.ConstantTimeCompare([]byte(got), []byte(expected)) == 1
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
