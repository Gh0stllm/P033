# P-033 payment lab

Open **P033-Payment-Lab.html** in a current desktop or mobile browser with JavaScript enabled. The HTML contains the entire demo and runs offline. Only following a reference link opens an external site. No wallet, login, server, API or money is required.

**Question.** If two people can supply the same evidence that a Bitcoin node accepts today, can the published record of the alert-key handover establish which one approved a new payment?

## Try it

1. Pick a destination and an amount. Run both cases. The hypothetical payment uses a fictional 50 BTC output and a fixed 1,000 sat fee.
2. Expand the destination test. Change the recipient after approval, then test a new approval. The original independent approval fails on the changed payment even with a valid legacy signature.
3. Optionally compare the public [court PDF](https://storage.courtlistener.com/recap/gov.uscourts.flsd.521536/gov.uscourts.flsd.521536.829.2.pdf) with its recorded SHA-256 fingerprint. This local comparison only confirms the bytes of that PDF. It has no effect on spending authority. Never supply a wallet, private key or other personal file.
4. Save the receipt. It contains public demonstration data and signatures. A fresh wallet replaces the disposable signing keys and reruns the simulation. Nothing can be broadcast.

## Six cases

| Evidence or rule | Owner | Other claimant |
| --- | --- | --- |
| Valid legacy signature | Accept | Accept |
| Plus matching P-033 digest and recipient ID | Accept | Accept |
| Legacy signature plus hypothetical signed reward inventory | Accept | Accept |
| Inventory and optional payment approval | Accept | Accept if omitted |
| Inventory and mandatory payment approval with trusted prior binding | Accept | Reject |
| Same mandatory rule with no prior binding | Reject | Reject |

These are independent counterfactual evaluations. There is no double spend on a ledger. In the first four cases both parties can present the same legacy signature and public evidence. Forwarding a transaction the owner actually signed would still pay the original recipient. The separate destination test shows why a fresh authorization matters.

**The fifth case assumes the missing fact.** At setup the model places a commitment to an independently generated ML-DSA-65 public key in a trusted record for this output. It also creates a public signed inventory. A holder with the separate key can authorize the exact payment. Anyone can copy a static record. In case six the verifier lacks a trusted binding and rejects both attempts even when the owner still has the separate private key. A newly chosen key cannot establish historical ownership.

The public exhibit does not supply this binding. No signature inside the encryption was checked. Its visible recipient ID agrees with [Malmi email 260](https://mmalmi.github.io/satoshi/#email-260). The exercise assumes no particular miner identity. It does not protect existing coins or satisfy the no-extra-participation goal.

## Scope and verification

The model uses real secp256k1 ECDSA and ML-DSA-65 signatures via the bundled noble libraries. Messages use domain-separated JSON arrays for a simulation. The signed payment covers the network label, output identifier, legacy public key, value, destination, amount, change recipient, change amount and fee. The inventory covers only the output and its legacy key and value. The system does not implement Bitcoin transaction serialization, Script, chain state or consensus. No quantum computation, recovery of keys or access to genuine signing material occurs.

Use Node.js 24.8 or newer with ML-DSA support. The standalone verifier needs no npm installation. It checks the supplied fixture's internal consistency, performs independent signature verification with Node's native crypto library and checks that the reported outcomes match the six expected cases. A receipt cannot establish when its synthetic keys were registered.

```sh
node verify.mjs browser-receipt.json
node verify.mjs sample.json
```

For a rebuild and 28 scenario checks, install the pinned dependencies. Only the installation needs a network connection.

```sh
npm ci --ignore-scripts
npm test
npm run build
```

The optional Playwright suite accepts CHROME pointing to a compatible Chrome or Chromium executable and P033_PDF pointing to the public exhibit. Run it with `npm run ui`. In this workspace macOS blocked standalone Chromium startup. Desktop and 390 px browser checks used the in-app browser instead. The exported browser receipt in this package passed the native verifier.

- [Historical evidence and identical observations, §§1.3 and 1.5](https://delvingbitcoin.org/t/what-survives-an-elliptic-curve-break-ownership-recovery-and-migration-of-existing-coins/3637/1)
- [OpenPGP recipient ID, RFC 4880 §5.1](https://www.rfc-editor.org/rfc/rfc4880.html#section-5.1)
- [ML-DSA standard, FIPS 204](https://csrc.nist.gov/pubs/fips/204/final)
- [Node crypto](https://nodejs.org/api/crypto.html)
