# P-033 | Bitcoin proof of publication

The exact inscribed document is P033-Whitepaper.pdf in this folder. Open Receipt.pdf for the one-page record. The document and receipt are separate. Only the whitepaper was inscribed.

On a machine with Node.js 22 or later, extract this ZIP, open a terminal in the extracted folder and run

    node verify.mjs

No wallet, network or package installation is required. For an optional comparison with a synchronized Bitcoin Core mainnet node that has block 982443 available, run

    node verify.mjs --core

That step invokes bitcoin-cli getblockhash and getrawtransaction with the block hash. It compares both entire transaction serializations, including witness data. It does not use a wallet. The offline test was run for this release. The optional local node check was not run.

## What is verified

1. The offline verifier hashes the 80-byte block header, checks its advertised target and compares the hash to the recorded value. Compare that value independently with your own node.
2. For each transaction it derives the txid from the serialization excluding SegWit fields, then applies its 13 Merkle siblings at the recorded zero-based position. Both roots must equal the root in the header.
3. The reveal spends output zero of the commit. The script and control block from its witness reconstruct the prior Taproot output using the BIP 341 single-leaf rule. The verifier checks the first output, postage and service amount. The separate 154-sat funding fee was reported by Blockstream. Computing it independently also requires the funding input's previous output.
4. It decodes the application/pdf envelope, reads 25 data pushes, compares all 12,585 bytes to the included document and checks its SHA-256. The raw reveal in this package was reconstructed from the observed transaction and PDF and checked against the SHA-256 of the full raw transaction returned by Blockstream.

A txid Merkle branch alone omits the witness. The Taproot check ties the included script and document to a mined output. This package does not contain a coinbase witness Merkle branch. Offline checks do not validate the full chain, prove that the supplied witness was the one mined, check current ownership, or authenticate authorship. For the exact mined witness and active chain check use --core. The inscription number and sat location come from the Ordinals index. They are not Bitcoin consensus fields. The timestamp is the block header time.

## Sources

- https://ordinals.com/inscription/3c84dba06c976d20e4637d5a77b1e2f4c8925c33f7d8cc5f0918d9dfaf4fd671i0
- https://blockstream.info/block/00000000000000000001676d55e19f25adeff680da28dbb3afaf7e1c2d778fda
- https://github.com/Blockstream/esplora/blob/master/API.md
- https://bips.dev/341/
- https://bips.dev/141/

The verification code is specific to these exact transaction layouts. The readable source is source.mjs. The offline executable verify.mjs bundles @noble/curves 2.5.2 and @noble/hashes 2.5.1 with esbuild 0.27.4. Corresponding licenses are included. SHA256SUMS contains release checksums for accidental corruption.
