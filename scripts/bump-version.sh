#!/usr/bin/env bash

# Version bump script for Blueprint Turborepo
# Usage: ./scripts/bump-version.sh <type> [scope]
#   type: patch, minor, major
#   scope: packages (default) or apps/<cluster-name>
#   For app clusters, bumps all services (frontend, backend, worker, etc.) to the same version

set -e

TYPE=$1
SCOPE=${2:-packages}

if [ -z "$TYPE" ]; then
  echo "Usage: $0 <patch|minor|major> [packages|apps/<cluster-name>]"
  echo ""
  echo "Examples:"
  echo "  $0 patch                    # Bump all packages patch version"
  echo "  $0 minor packages           # Bump all packages minor version"
  echo "  $0 major packages           # Bump all packages major version"
  echo "  $0 patch apps/demo          # Bump all services in demo cluster to same version"
  echo "  $0 patch apps/psyscreen     # Bump all services in psyscreen cluster to same version"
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
  cluster_path="$SCOPE"
  cluster_name=$(basename "$cluster_path")
  
  # Check if cluster directory exists
  if [ ! -d "$cluster_path" ]; then
    echo "Error: Cluster directory '$cluster_path' not found"
    exit 1
  fi
  
  # Find all package.json files in the cluster (excluding infra, docs, node_modules, etc.)
  pkg_files=$(find "$cluster_path" -name "package.json" \
    -not -path "*/node_modules/*" \
    -not -path "*/infra/*" \
    -not -path "*/docs/*" \
    -not -path "*/.turbo/*" \
    -not -path "*/dist/*")
  
  if [ -z "$pkg_files" ]; then
    echo "Error: No package.json files found in cluster '$cluster_path'"
    echo "Expected structure: apps/$cluster_name/{frontend,backend,worker,...}/package.json"
    exit 1
  fi
  
  echo "Bumping all services in cluster '$cluster_name' $TYPE version..."
  echo ""
  
  # Get the first version to use as reference
  first_pkg=$(echo "$pkg_files" | head -1)
  reference_version=$(grep -o '"version": "[^"]*"' "$first_pkg" | cut -d'"' -f4)
  
  if [ -z "$reference_version" ]; then
    echo "Error: Could not determine current version from $first_pkg"
    exit 1
  fi
  
  # Calculate new version
  IFS='.' read -r major minor patch <<< "$reference_version"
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
  
  # Bump all package.json files in the cluster
  bumped_count=0
  for pkg_file in $pkg_files; do
    # Extract current version
    current_version=$(grep -o '"version": "[^"]*"' "$pkg_file" | cut -d'"' -f4)
    
    if [ -z "$current_version" ]; then
      echo "Warning: No version found in $pkg_file, skipping"
      continue
    fi
    
    # Update version in package.json
    if [[ "$OSTYPE" == "darwin"* ]]; then
      # macOS
      sed -i '' "s/\"version\": \"$current_version\"/\"version\": \"$new_version\"/g" "$pkg_file"
    else
      # Linux
      sed -i "s/\"version\": \"$current_version\"/\"version\": \"$new_version\"/g" "$pkg_file"
    fi
    
    echo "✓ Updated $pkg_file: $current_version → $new_version"
    bumped_count=$((bumped_count + 1))
  done
  
  echo ""
  echo "✅ Bumped $bumped_count service(s) in cluster '$cluster_name' to v$new_version"
  echo ""
  echo "Next steps:"
  echo "  1. Review changes: git diff"
  echo "  2. Commit: git commit -m 'chore: bump $cluster_name cluster to v$new_version'"
  echo "  3. Tag: git tag apps/$cluster_name/v$new_version"
  echo "  4. Push: git push origin staging && git push origin apps/$cluster_name/v$new_version"
  
else
  echo "Error: Invalid scope '$SCOPE'"
  echo "Use 'packages' or 'apps/<cluster-name>'"
  exit 1
fi

