package contract_test

import (
	"encoding/json"
	"strings"
	"testing"

	"github.com/Orvii/doppel/ai-gateway/internal/contract"
)

const demoWindowText = `[0] {"actions":["type"],"name":"Name","role":"entry","selected":false,"text":""}
[1] {"actions":["select"],"name":"Blue","role":"list item","selected":false,"text":""}
[2] {"actions":["select"],"name":"Green","role":"list item","selected":false,"text":""}
[3] {"actions":["click"],"name":"Save","role":"button","selected":false,"text":""}
[4] {"actions":[],"name":"Ready","role":"status","selected":false,"text":""}`

func strPtr(s string) *string { return &s }

func TestParseWindowRows_MatchesRustFormat(t *testing.T) {
	rows, err := contract.ParseWindowRows(demoWindowText)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(rows) != 5 {
		t.Fatalf("expected 5 rows, got %d", len(rows))
	}
	if rows[0].Role != "entry" || !rows[0].Supports("type") {
		t.Fatalf("row 0 mismatch: %+v", rows[0])
	}
	if rows[2].Name != "Green" || !rows[2].Supports("select") {
		t.Fatalf("row 2 mismatch: %+v", rows[2])
	}
	if rows[3].Name != "Save" || !rows[3].Supports("click") {
		t.Fatalf("row 3 mismatch: %+v", rows[3])
	}
}

func TestValidatePlan_AcceptsValidDemoBatch(t *testing.T) {
	rows, err := contract.ParseWindowRows(demoWindowText)
	if err != nil {
		t.Fatal(err)
	}
	plan := contract.Plan{
		Actions: []contract.Action{
			{Op: "type", Target: 0, Text: strPtr("Orvii")},
			{Op: "select", Target: 2},
			{Op: "click", Target: 3},
		},
	}
	if err := contract.ValidatePlan(plan, rows, strPtr("Orvii")); err != nil {
		t.Fatalf("valid plan rejected: %v", err)
	}

	// click ve select eylemlerinde text alanı JSON'a hiç yazılmamalı (serde deny_unknown_fields uyumu).
	encoded, err := json.Marshal(plan)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(encoded), `{"op":"click","target":3,"text"`) {
		t.Fatalf("click action unexpectedly serialized text field: %s", encoded)
	}
}

func TestValidatePlan_EnforcesDoppelSafetyRules(t *testing.T) {
	rows, _ := contract.ParseWindowRows(demoWindowText)

	cases := []struct {
		name  string
		plan  contract.Plan
		value *string
	}{
		{
			name: "repeated target",
			plan: contract.Plan{Actions: []contract.Action{
				{Op: "click", Target: 3},
				{Op: "click", Target: 3},
			}},
		},
		{
			name: "unsupported op on target",
			plan: contract.Plan{Actions: []contract.Action{
				{Op: "click", Target: 0},
			}},
		},
		{
			name: "value mismatch on type",
			plan: contract.Plan{Actions: []contract.Action{
				{Op: "type", Target: 0, Text: strPtr("InjectedValue")},
			}},
			value: strPtr("Orvii"),
		},
		{
			name: "nul byte in text",
			plan: contract.Plan{Actions: []contract.Action{
				{Op: "type", Target: 0, Text: strPtr("Orv\x00ii")},
			}},
			value: strPtr("Orv\x00ii"),
		},
		{
			name: "more than 4 actions",
			plan: contract.Plan{Actions: []contract.Action{
				{Op: "type", Target: 0, Text: strPtr("Orvii")},
				{Op: "select", Target: 1},
				{Op: "select", Target: 2},
				{Op: "click", Target: 3},
				{Op: "click", Target: 4},
			}},
			value: strPtr("Orvii"),
		},
		{
			name: "text attached to click",
			plan: contract.Plan{Actions: []contract.Action{
				{Op: "click", Target: 3, Text: strPtr("bad")},
			}},
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if err := contract.ValidatePlan(tc.plan, rows, tc.value); err == nil {
				t.Fatalf("expected validation error for case %q, got nil", tc.name)
			}
		})
	}
}
