"""Guard the published subpath, source tree and counter against host-only builds."""
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]


class SectionTests(unittest.TestCase):
    def test_section(self):
        source = ROOT / "merged/retrocomputerstore"
        tests = sorted((source / "tests").glob("*.test.mjs"))
        self.assertTrue(tests)
        subprocess.run(["node", "--test", *tests], cwd=source, check=True)
        subprocess.run([sys.executable, "-m", "unittest", "discover", "-s", "tests"],
                       cwd=source, check=True)
        subprocess.run([sys.executable, "scripts/build.py"], cwd=ROOT, check=True)
        public = ROOT / "dist/retrocomputerstore"
        page = (public / "index.html").read_text()
        self.assertIn('href="https://coolcode.ca/decadebox/retrocomputerstore/"', page)
        self.assertIn("github.com/jsdyer/decadebox/tree/main/merged/retrocomputerstore", page)
        self.assertEqual(page.count("/assets/tool-metrics.js"), 1)
        self.assertIn('data-tool-id="retrocomputerstore"', page)
        self.assertIn('href="/decadebox/"', page)
        self.assertNotIn("merged/retrocomputerstore/tree/main/", page)
        home = (ROOT / "dist/index.html").read_text()
        self.assertIn('href="/decadebox/retrocomputerstore/#dilemma=1983&amp;view=play"', home)
        for asset in (source / "web").rglob("*"):
            if asset.is_file() and asset.suffix != ".html":
                self.assertEqual((public / asset.relative_to(source / "web")).read_bytes(),
                                 asset.read_bytes(), asset.name)
