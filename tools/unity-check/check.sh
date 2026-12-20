#!/bin/sh
# Compiles the Unity view's C# against stand-ins for Unity's API (UnityStubs.cs), to catch mistakes
# before a 10-minute build on GitHub. It can't prove the code works in Unity, or that Unity's API is
# what the stand-ins say; the GitHub build is still the real test.
#
# Needs Microsoft's C# compiler (the Microsoft.Net.Compilers.Toolset package from nuget.org, unzipped).
# Usage: CSC=/path/to/tasks/net472/csc.exe sh tools/unity-check/check.sh
set -e
here=$(cd "$(dirname "$0")" && pwd)
unity="$here/../../unity/Assets"
: "${CSC:?Set CSC to the path of csc.exe}"
out=$(mktemp -d)
"$CSC" -nologo -langversion:9 -nullable:disable -target:library -out:"$out/check.dll" \
  -define:UNITY_EDITOR "$here/UnityStubs.cs" "$unity"/Scripts/*.cs "$unity"/Editor/*.cs
echo "Unity C# check: OK"
