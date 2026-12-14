// Sequence analysis used by the workbench. Runs in the browser and in Node (see tests/).
(function (root) {
  const BASES = "TCAG";
  const AMINO = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";
  const COMPLEMENT = {
    A: "T", T: "A", C: "G", G: "C", N: "N", R: "Y", Y: "R", S: "S", W: "W",
    K: "M", M: "K", B: "V", V: "B", D: "H", H: "D",
  };

  // Reads the first FASTA record, or a bare sequence. RNA is converted to DNA.
  function parseFasta(text) {
    let name = "";
    const body = [];
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim();
      if (line.startsWith(">")) {
        if (name || body.length) break;
        name = line.slice(1).trim();
      } else if (line) {
        body.push(line);
      }
    }
    const sequence = body.join("").replace(/[\s\d]/g, "").toUpperCase().replace(/U/g, "T");
    const invalid = [...new Set(sequence)].filter((c) => !(c in COMPLEMENT));
    return { name, sequence, invalid };
  }

  function reverseComplement(seq) {
    let out = "";
    for (let i = seq.length - 1; i >= 0; i--) out += COMPLEMENT[seq[i]];
    return out;
  }

  // GC share of the unambiguous bases, 0 to 1.
  function gcContent(seq) {
    let gc = 0;
    let total = 0;
    for (const c of seq) {
      if (c === "G" || c === "C") gc++;
      if (BASES.includes(c)) total++;
    }
    return total ? gc / total : 0;
  }

  function translateCodon(codon) {
    const [a, b, c] = [...codon].map((x) => BASES.indexOf(x));
    return a < 0 || b < 0 || c < 0 ? "X" : AMINO[a * 16 + b * 4 + c];
  }

  function translate(seq) {
    let out = "";
    for (let i = 0; i + 3 <= seq.length; i += 3) out += translateCodon(seq.slice(i, i + 3));
    return out;
  }

  // ATG-to-stop reading frames on both strands. start/end are 0-based, half-open,
  // on the forward strand, and include the stop codon.
  function findOrfs(seq, minAminoAcids) {
    const orfs = [];
    for (const strand of ["+", "-"]) {
      const s = strand === "+" ? seq : reverseComplement(seq);
      for (let frame = 0; frame < 3; frame++) {
        let open = -1;
        for (let i = frame; i + 3 <= s.length; i += 3) {
          const codon = s.slice(i, i + 3);
          if (open < 0) {
            if (codon === "ATG") open = i;
          } else if (translateCodon(codon) === "*") {
            const end = i + 3;
            const length = (i - open) / 3;
            if (length >= minAminoAcids) {
              orfs.push({
                strand,
                frame: frame + 1,
                length,
                start: strand === "+" ? open : s.length - end,
                end: strand === "+" ? end : s.length - open,
                protein: translate(s.slice(open, i)),
              });
            }
            open = -1;
          }
        }
      }
    }
    return orfs.sort((a, b) => b.length - a.length);
  }

  const api = { parseFasta, reverseComplement, gcContent, translate, findOrfs };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Seq = api;
})(typeof window !== "undefined" ? window : globalThis);
