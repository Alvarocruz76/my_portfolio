const test = require("node:test");
const assert = require("node:assert");
const Seq = require("../seq.js");
const { INSULIN } = require("../samples.js");

test("parses FASTA, RNA and numbered input; stops at the second record", () => {
  assert.deepStrictEqual(Seq.parseFasta(">a b\nacg\nuu\n>c\nAAA"), { name: "a b", sequence: "ACGTT", invalid: [] });
  assert.strictEqual(Seq.parseFasta("1 acgt 5 acgt").sequence, "ACGTACGT");
  assert.deepStrictEqual(Seq.parseFasta("ACGZ!").invalid, ["Z", "!"]);
});

test("reverse complement handles ambiguity codes and round-trips", () => {
  assert.strictEqual(Seq.reverseComplement("ATGCRN"), "NYGCAT");
  assert.strictEqual(Seq.reverseComplement(Seq.reverseComplement("ACGTRYSWKMBDHVN")), "ACGTRYSWKMBDHVN");
});

test("GC content ignores ambiguous bases", () => {
  assert.strictEqual(Seq.gcContent("GCNN"), 1);
  assert.strictEqual(Seq.gcContent("ATGC"), 0.5);
  assert.strictEqual(Seq.gcContent(""), 0);
});

test("translates human insulin to the 110-residue preproinsulin", () => {
  const orf = Seq.findOrfs(Seq.parseFasta(INSULIN).sequence, 20)[0];
  assert.strictEqual(
    orf.protein,
    "MALWMRLLPLLALLALWGPDPAAAFVNQHLCGSHLVEALYLVCGERGFFYTPKTRREAEDLQVGQVELGGGPGAGSLQPLALEGSLQKRGIVEQCCTSICSLYQLENYCN"
  );
  assert.deepStrictEqual([orf.length, orf.strand, orf.start, orf.end], [110, "+", 0, 333]);
});

test("reports reverse-strand ORFs in forward coordinates", () => {
  const seq = "CC" + Seq.reverseComplement("ATGAAATTTTAA") + "G";
  const [orf] = Seq.findOrfs(seq, 1);
  assert.deepStrictEqual([orf.strand, orf.start, orf.end, orf.protein], ["-", 2, 14, "MKF"]);
});
