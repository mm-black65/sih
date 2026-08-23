# ==============================================================================
# UAV–ASV Joint Emergency Flood Response System — Makefile
# ==============================================================================

.PHONY: help dev build start run-cv run-esp32 run-all install clean lint

help:
	@echo "UAV–ASV Flood Response Dashboard & Hardware Commands:"
	@echo "  make dev          - Start the Full-Stack Node.js/Vite Server (port 3000)"
	@echo "  make run-cv       - Start Computer Vision (CV) stream bridge (Python)"
	@echo "  make run-esp32    - Start ESP32 USB Serial telemetry forwarder (Python)"
	@echo "  make build        - Compile full production React UI + Server bundle"
	@echo "  make lint         - Run TypeScript type checks"
	@echo "  make install      - Install npm and python dependencies"

dev:
	npm run dev

build:
	npm run build

start:
	npm run start

lint:
	npm run lint

run-cv:
	python3 scripts/cv_bridge.py

run-esp32:
	python3 scripts/esp32_serial_bridge.py --port COM3

install:
	npm install
	pip install pyserial opencv-python ultralytics

clean:
	npm run clean
