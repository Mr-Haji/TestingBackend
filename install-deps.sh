#!/bin/bash

# Find all directories containing package.json and run npm install
find . -maxdepth 2 -name "package.json" -type f | while read -r package_file; do
    dir=$(dirname "$package_file")
    echo "Installing dependencies in $dir..."
    (cd "$dir" && npm install)
done 