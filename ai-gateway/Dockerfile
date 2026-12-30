FROM golang:1.24-alpine AS builder
WORKDIR /src
COPY go.mod ./
COPY cmd ./cmd
COPY internal ./internal

RUN go vet ./... && go test ./...

# Linux çalışma zamanı ikilisi
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /out/doppel-ai ./cmd/doppel-ai

# Tauri Windows sidecar ikilisi (cross-compile)
RUN CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /out/doppel-ai-x86_64-pc-windows-msvc.exe ./cmd/doppel-ai

FROM scratch AS windows-sidecar
COPY --from=builder /out/doppel-ai-x86_64-pc-windows-msvc.exe /doppel-ai-x86_64-pc-windows-msvc.exe

FROM alpine:3.21 AS runtime
RUN apk add --no-cache ca-certificates
COPY --from=builder /out/doppel-ai /usr/local/bin/doppel-ai
EXPOSE 8787
ENTRYPOINT ["/usr/local/bin/doppel-ai"]
CMD ["--addr", "127.0.0.1:8787"]
