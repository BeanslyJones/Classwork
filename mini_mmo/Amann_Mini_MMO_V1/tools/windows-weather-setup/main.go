// Builds the separate preview launcher. Place the release zip next to this
// source as payload.zip, then build for windows/amd64 with Go 1.24 or newer.
package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	_ "embed"
	"errors"
	"fmt"
	"io"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

//go:embed payload.zip
var payload []byte

const dashboard = "127.0.0.1:8091"

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		fmt.Fprintln(os.Stderr, "Press Enter to close.")
		_, _ = fmt.Scanln()
		os.Exit(1)
	}
}

func run() error {
	root := os.Getenv("LOCALAPPDATA")
	if root == "" {
		return errors.New("LOCALAPPDATA is missing. Run this launcher on Windows.")
	}
	node, err := exec.LookPath("node.exe")
	if err != nil {
		return errors.New("Install Node.js LTS with npm before launching this preview.")
	}
	_, err = exec.LookPath("npm.cmd")
	if err != nil {
		return errors.New("npm.cmd was not found on PATH.")
	}
	if connection, err := net.DialTimeout("tcp", dashboard, 300*time.Millisecond); err == nil {
		connection.Close()
		return errors.New("Port 8091 is in use. Close the existing operations dashboard first.")
	}

	parent := filepath.Join(root, "AmannAssault")
	if err := os.MkdirAll(parent, 0755); err != nil {
		return err
	}
	checksum := fmt.Sprintf("%x", sha256.Sum256(payload))
	destination := filepath.Join(parent, "GeographicWeather-R10-2026-11-23-"+checksum[:12])
	if err := install(parent, destination, checksum); err != nil {
		return err
	}
	game := filepath.Join(destination, "Classwork")
	if _, err := os.Stat(filepath.Join(game, "nats-server.exe")); err != nil {
		return errors.New("Bundled NATS server is missing. Extract a fresh R10 preview.")
	}
	fmt.Println("Amann Assault R10 — bundled NATS 2.11.8")
	fmt.Println("Preview files:", game)
	fmt.Println("Operations dashboard: http://" + dashboard)
	fmt.Println("Start 2 workers, then Start geographic weather. Keep this window open.")
	command := exec.Command(node, "ops/server.js")
	command.Dir = game
	command.Env = append(os.Environ(), "OPS_PORT=8091")
	command.Stdin, command.Stdout, command.Stderr = os.Stdin, os.Stdout, os.Stderr
	if err := command.Start(); err != nil {
		return err
	}
	go func() {
		for i := 0; i < 25; i++ {
			connection, err := net.DialTimeout("tcp", dashboard, 200*time.Millisecond)
			if err == nil {
				connection.Close()
				_ = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", "http://"+dashboard).Run()
				return
			}
			time.Sleep(200 * time.Millisecond)
		}
	}()
	return command.Wait()
}

func install(parent, destination, checksum string) error {
	marker := filepath.Join(destination, ".payload-sha256")
	if data, err := os.ReadFile(marker); err == nil && string(data) == checksum {
		return nil
	}
	if _, err := os.Stat(destination); err == nil {
		return fmt.Errorf("An existing folder could not be verified at %s", destination)
	}
	staging, err := os.MkdirTemp(parent, "weather-preview-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(staging)
	if err := unpack(staging); err != nil {
		return err
	}
	game := filepath.Join(staging, "Classwork")
	command := exec.Command("cmd.exe", "/d", "/c", "npm.cmd", "ci", "--no-audit", "--no-fund")
	command.Dir, command.Stdin, command.Stdout, command.Stderr = game, os.Stdin, os.Stdout, os.Stderr
	if err := command.Run(); err != nil {
		return fmt.Errorf("Install npm dependencies: %w", err)
	}
	if _, err := os.Stat(filepath.Join(game, "node_modules", "nats", "package.json")); err != nil {
		return errors.New("The NATS npm package was not installed. Check network access and try again.")
	}
	if err := os.WriteFile(filepath.Join(staging, ".payload-sha256"), []byte(checksum), 0644); err != nil {
		return err
	}
	if err := os.Rename(staging, destination); err != nil {
		if data, readErr := os.ReadFile(marker); readErr == nil && string(data) == checksum {
			return nil
		}
		return err
	}
	return nil
}

func unpack(destination string) error {
	reader, err := zip.NewReader(bytes.NewReader(payload), int64(len(payload)))
	if err != nil {
		return err
	}
	for _, entry := range reader.File {
		local := filepath.FromSlash(entry.Name)
		if !filepath.IsLocal(local) || entry.Mode()&os.ModeSymlink != 0 {
			return fmt.Errorf("Invalid archive path %q", entry.Name)
		}
		target := filepath.Join(destination, local)
		if entry.FileInfo().IsDir() {
			if err := os.MkdirAll(target, 0755); err != nil {
				return err
			}
			continue
		}
		if err := os.MkdirAll(filepath.Dir(target), 0755); err != nil {
			return err
		}
		if err := unpackFile(entry, target); err != nil {
			return err
		}
	}
	return nil
}

func unpackFile(entry *zip.File, target string) error {
	source, err := entry.Open()
	if err != nil {
		return err
	}
	defer source.Close()
	file, err := os.OpenFile(target, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0644)
	if err != nil {
		return err
	}
	_, writeErr := io.Copy(file, source)
	return errors.Join(writeErr, file.Close())
}
