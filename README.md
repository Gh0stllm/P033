# Historical Evidence and Payment Authority in Bitcoin

**Gh0stllm · 31 December 2026 · Working paper v1.0**

[One-page image](P033.png) · [Read the six-page paper](https://ordinals.com/content/3c84dba06c976d20e4637d5a77b1e2f4c8925c33f7d8cc5f0918d9dfaf4fd671i0) · [Bitcoin inscription #128347461](https://ordinals.com/inscription/128347461) · [Related discussion on Delving Bitcoin](https://delvingbitcoin.org/t/3637)

Suppose a signed list proves who mined a particular 50 BTC reward. Years later two people can satisfy its original signature check. One wants to pay 12.5 BTC to Harbor. The other wants to pay Orchard. **What can a Bitcoin node learn from the list about which payment the holder approved?**

Both people can present the same list. In our model, even a perfect public inventory leaves the choice of recipient unresolved. The result matters for proposals to protect early pay-to-public-key outputs after a hypothetical loss of exclusive signing ability, while preserving every ordinary spend and requiring no new action from the holder.

## What the archive tells us

[Exhibit P-033](https://storage.courtlistener.com/recap/gov.uscourts.flsd.521536/gov.uscourts.flsd.521536.829.2.pdf) shows an encrypted message dated 26 April 2011 concerning the Bitcoin alert key. The first twelve decoded bytes identify an OpenPGP recipient key ID, `17C03C8360CB2496`. The prefix matches the block addressed to Gavin in [Martti Malmi’s correspondence, message 260](https://mmalmi.github.io/satoshi/#email-260).

The identifier tells us which key the message targeted. It cannot authenticate the sender, date the ciphertext or link a particular reward to an independent spending credential. We did not decrypt the message. The paper gives the transcription, fingerprints, public signature checks and limits of the evidence on page 2.

The question builds on [Faycal’s discussion of existing coins, §§1.3 and 1.5](https://delvingbitcoin.org/t/3637). The discussion link goes to the original thread.

## The recipient test

We gave a synthetic output a stronger record than the exhibit provides. A second key had already been linked to it, and a public certificate identified the output. We then changed only the destination and supplied a fresh valid legacy signature. The old independent approval for Harbor failed for Orchard. A new approval for Orchard passed.

| Rule tested | Holder | Other claimant |
| --- | --- | --- |
| Legacy signature and public inventory | Accepted | Accepted |
| Independent payment approval optional | Accepted | Accepted |
| Independent approval required under a previously linked key | Accepted | Rejected |
| Same requirement without a prior link | Rejected | Rejected |
| Each claimant chooses their own verification key | Accepted | Accepted |

The last row comes from a separate two-key control. Across 64 trials, both signers passed when allowed to choose their own key. If the verifier expected key A, A passed 64 times and B passed zero times. These are deterministic checks of the rules, not security estimates.

The result depends on what the verifier can observe. A surviving, independently verifiable private relationship could change the analysis. We found no such relationship in the visible handover. The tests establish no miner attribution, introduce no Bitcoin consensus rule and protect no existing coins.

## Reproduce the work

Download this repository and open the [offline payment lab](experiments/P033-Payment-Lab.html) in a browser. It uses disposable synthetic keys. No wallet or private data is needed.

From the repository root, run these checks with Node.js 24.22.1. They need no package installation.

```sh
node experiments/verify.mjs experiments/browser-receipt.json
node experiments/controls.mjs
node proof/verify.mjs
```

- [Experimental methods](experiments/REPLICATION.md) and [28 scenario checks](experiments/results.json)
- [Eleven control cases](experiments/controls.json) across 64 trials, for 704 decisions
- [Bitcoin proof and verification instructions](proof/README.md) and [publication receipt](proof/Receipt.pdf)

## Publication record

The [reveal transaction](https://blockstream.info/tx/3c84dba06c976d20e4637d5a77b1e2f4c8925c33f7d8cc5f0918d9dfaf4fd671) contains the entire 12,585-byte PDF. The commit and reveal were included in [block 982443](https://blockstream.info/block/00000000000000000001676d55e19f25adeff680da28dbb3afaf7e1c2d778fda) with a header time of 11:38:12 UTC on 31 December 2026.

The SHA-256 of the inscribed file is `fb2ce8c3470d635750b67cb77f2fed640a41e2e1ed0da28ea46bcfd88d7a6a21`.

The offline verifier checks both transaction ID branches and the Taproot commitment to the precise script containing the PDF. For an independent active-chain and full witness comparison, run `node proof/verify.mjs --core` against a synchronized Bitcoin Core mainnet node with the block available. The publication record establishes file inclusion. It cannot prove authorship or validate a research conclusion.

## Open question

Can an early wallet format demonstrate, during an ordinary spend, an independent link between a particular output and the holder’s choice of destination? A public format reference and a synthetic example would help. Please keep wallet backups and signing material private.

AI tools assisted with research, drafting and implementation. This working paper has not undergone peer review.
