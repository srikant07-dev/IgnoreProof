// Adapter only. This external oracle delegates parsing and every decision to Moby.
// Build it for wasip1: Moby follows the host's path separator, so a Windows
// build would not behave like a Linux builder.
//
// Usage: reference ROOT COUNT. Reads ROOT/cN/.dockerignore and ROOT/cN.paths.
// Prints "N<TAB>path" for each ignored path and "N<TAB>" when Moby rejects the file.
package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"

	"github.com/moby/patternmatcher"
	"github.com/moby/patternmatcher/ignorefile"
)

func run(out *bufio.Writer, root string, n int) {
	f, err := os.Open(fmt.Sprintf("%s/c%d/.dockerignore", root, n))
	if err != nil {
		panic(err)
	}
	defer f.Close()
	lines, err := ignorefile.ReadAll(f)
	if err != nil {
		panic(err)
	}
	data, err := os.ReadFile(fmt.Sprintf("%s/c%d.paths", root, n))
	if err != nil {
		panic(err)
	}
	pm, err := patternmatcher.New(lines)
	if err != nil {
		fmt.Fprintf(out, "%d\t\n", n)
		return
	}
	found := []string{}
	for _, path := range strings.Split(string(data), "\n") {
		ignored, err := pm.MatchesOrParentMatches(path)
		if err != nil {
			fmt.Fprintf(out, "%d\t\n", n)
			return
		}
		if ignored {
			found = append(found, path)
		}
	}
	for _, path := range found {
		fmt.Fprintf(out, "%d\t%s\n", n, path)
	}
}

func main() {
	count, err := strconv.Atoi(os.Args[2])
	if err != nil {
		panic(err)
	}
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	for n := 0; n < count; n++ {
		run(out, os.Args[1], n)
	}
}
