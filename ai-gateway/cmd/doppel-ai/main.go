// doppel-ai, Tauri tarafının yerel DOPPEL_BASE_URL olarak bağlanabileceği Go AI yönlendiricisidir.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/Orvii/doppel/ai-gateway/internal/planner"
	"github.com/Orvii/doppel/ai-gateway/internal/server"
)

func main() {
	defaultAddr := envOr("AI_GATEWAY_ADDR", "127.0.0.1:8787")
	addr := flag.String("addr", defaultAddr, "listen address (host:port)")
	allowNonLoopback := flag.Bool("allow-non-loopback", os.Getenv("AI_GATEWAY_ALLOW_NON_LOOPBACK") == "1", "allow non-loopback bind (for container port forwarding)")
	flag.Parse()

	host, _, err := net.SplitHostPort(*addr)
	if err != nil {
		fmt.Fprintf(os.Stderr, "invalid listen address: %v\n", err)
		os.Exit(1)
	}
	if !*allowNonLoopback && !isLoopback(host) {
		fmt.Fprintln(os.Stderr, "gateway only binds to loopback addresses (127.0.0.1, localhost, ::1)")
		os.Exit(1)
	}

	var planners []planner.Planner
	if upstreamURL := os.Getenv("AI_UPSTREAM_URL"); upstreamURL != "" {
		up, err := planner.NewUpstreamPlanner(planner.UpstreamConfig{
			BaseURL: upstreamURL,
			APIKey:  os.Getenv("AI_UPSTREAM_API_KEY"),
			Model:   os.Getenv("AI_UPSTREAM_MODEL"),
		})
		if err != nil {
			fmt.Fprintf(os.Stderr, "upstream config error: %v\n", err)
			os.Exit(1)
		}
		planners = append(planners, up)
	}
	if fallbackURL := os.Getenv("AI_FALLBACK_URL"); fallbackURL != "" {
		fb, err := planner.NewUpstreamPlanner(planner.UpstreamConfig{
			BaseURL: fallbackURL,
			APIKey:  os.Getenv("AI_FALLBACK_API_KEY"),
			Model:   os.Getenv("AI_FALLBACK_MODEL"),
		})
		if err != nil {
			fmt.Fprintf(os.Stderr, "fallback config error: %v\n", err)
			os.Exit(1)
		}
		planners = append(planners, fb)
	}
	var p planner.Planner = planner.DemoPlanner{}
	if len(planners) == 1 {
		p = planners[0]
	} else if len(planners) > 1 {
		p = &planner.FallbackPlanner{Planners: planners}
	}

	srv := &http.Server{
		Addr:              *addr,
		Handler:           server.NewHandler(server.Config{Planner: p, BearerToken: os.Getenv("AI_GATEWAY_TOKEN")}),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      40 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	go func() {
		<-ctx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutdownCtx)
	}()

	fmt.Printf("doppel-ai listening on http://%s (mode=%s)\n", *addr, p.Mode())
	if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		fmt.Fprintf(os.Stderr, "server error: %v\n", err)
		os.Exit(1)
	}
}

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func isLoopback(host string) bool {
	if host == "localhost" {
		return true
	}
	ip := net.ParseIP(host)
	return ip != nil && ip.IsLoopback()
}
