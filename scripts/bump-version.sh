#!/usr/bin/env bash

# Version bump script for Blueprint Turborepo
# Usage: ./scripts/bump-version.sh <type> [scope]
#   type: patch, minor, major
#   scope: packages (default) or apps/<app-name>

set -e

TYPE=$1
SCOPE=${2:-packages}

if [ -z "$TYPE" ]; then
  echo "Usage: $0 <patch|minor|major> [packages|apps/<app-name>]"
  echo ""
  echo "Examples:"
  echo "  $0 patch                    # Bump all packages patch version"
  echo "  $0 minor packages           # Bump all packages minor version"
  echo "  $0 major packages           # Bump all packages major version"
  echo "  $0 patch apps/sample/api    # Bump specific app patch version"
  exit 1
fi

if [[ ! "$TYPE" =~ ^(patch|minor|major)$ ]]; then
  echo "Error: Type must be 'patch', 'minor', or 'major'"
  exit 1
fi

# Function to bump version in a package.json
bump_version() {
  local file=$1
  local current_version=$(grep -o '"version": "[^"]*"' "$file" | cut -d'"' -f4)
  
  if [ -z "$current_version" ]; then
    echo "Warning: No version found in $file"
    return
  fi
  
  IFS='.' read -r major minor patch <<< "$current_version"
  
  case $TYPE in
    patch)
      patch=$((patch + 1))
      ;;
    minor)
      minor=$((minor + 1))
      patch=0
      ;;
    major)
      major=$((major + 1))
      minor=0
      patch=0
      ;;
  esac
  
  new_version="$major.$minor.$patch"
  
  # Update version in package.json
  if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    sed -i '' "s/\"version\": \"$current_version\"/\"version\": \"$new_version\"/g" "$file"
  else
    # Linux
    sed -i "s/\"version\": \"$current_version\"/\"version\": \"$new_version\"/g" "$file"
  fi
  
  echo "✓ Updated $file: $current_version → $new_version"
}

# Bump versions based on scope
if [ "$SCOPE" == "packages" ]; then
  echo "Bumping all packages $TYPE version..."
  echo ""
  
  for pkg in packages/*/package.json; do
    # Skip archived packages
    if [[ "$pkg" == *"/archive/"* ]]; then
      continue
    fi
    
    if [ -f "$pkg" ]; then
      bump_version "$pkg"
    fi
  done
  
  # Get new version from first package
  first_pkg=$(find packages -name "package.json" -not -path "*/node_modules/*" -not -path "*/archive/*" | head -1)
  new_version=$(grep -o '"version": "[^"]*"' "$first_pkg" | cut -d'"' -f4)
  
  echo ""
  echo "✅ All packages bumped to v$new_version"
  echo ""
  echo "Next steps:"
  echo "  1. Review changes: git diff"
  echo "  2. Commit: git commit -m 'chore: bump packages to v$new_version'"
  echo "  3. Tag: git tag packages/v$new_version"
  echo "  4. Push: git push origin main && git push origin packages/v$new_version"
  
elif [[ "$SCOPE" == apps/* ]]; then
  app_path="$SCOPE"
  
  if [ ! -f "$app_path/package.json" ]; then
    echo "Error: $app_path/package.json not found"
    exit 1
  fi
  
  echo "Bumping $app_path $TYPE version..."
  echo ""
  
  bump_version "$app_path/package.json"
  
  new_version=$(grep -o '"version": "[^"]*"' "$app_path/package.json" | cut -d'"' -f4)
  app_name=$(basename "$app_path")
  
  echo ""
  echo "✅ $app_path bumped to v$new_version"
  echo ""
  echo "Next steps:"
  echo "  1. Review changes: git diff"
  echo "  2. Commit: git commit -m 'chore: bump $app_name to v$new_version'"
  echo "  3. Tag: git tag apps/$app_name/v$new_version"
  echo "  4. Push: git push origin main && git push origin apps/$app_name/v$new_version"
  
else
  echo "Error: Invalid scope '$SCOPE'"
  echo "Use 'packages' or 'apps/<app-name>'"
  exit 1
fi

