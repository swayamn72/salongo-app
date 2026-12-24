# Builds the browser copy the tests use.
cd "$(dirname "$0")/.." && EXPO_PUBLIC_API_URL=${1:-http://localhost:8090} EXPO_PUBLIC_TEST_BUILD=1 CI=1 npx expo export -p web 2>&1 | grep -iE "error|exported|unable" 
