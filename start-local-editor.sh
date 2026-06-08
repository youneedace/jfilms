#!/bin/bash

# Exit on error
set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
EDITOR_DIR="$SCRIPT_DIR/local-editor"

echo "===================================================="
echo "Setting up Local AI Photo Editor (localhost)"
echo "===================================================="

# Create editor directory if it doesn't exist
mkdir -p "$EDITOR_DIR"
cd "$EDITOR_DIR"

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate

# Upgrade pip
echo "Upgrading pip..."
pip install --upgrade pip

# Install iopaint
echo "Installing iopaint (this may take a few minutes)..."
pip install iopaint

echo "===================================================="
echo "Installation complete!"
echo "Starting local AI photo editor on http://127.0.0.1:8080"
echo "The first time you erase an object, it will auto-download"
echo "the lightweight LaMa model (~100MB)."
echo "===================================================="

# Start iopaint
iopaint start --model=lama --host=127.0.0.1 --port=8080
