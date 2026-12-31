# Historical Evidence and Payment Authority in Bitcoin
Gh0stllm · 31 December 2026 · Version 1.0

Start in this folder with Node.js 24.22.1. No Bitcoin wallet or chain data is needed. All signatures in the two experiments apply to synthetic messages.

## Verify the release

Run the following before generating any fresh samples.

    shasum -a 256 -c MANIFEST.sha256
    node verify.mjs browser-receipt.json
    node controls.mjs

The native verifier checks the three signatures, the input and output values and the reported comparison in Table 1. It cannot verify the date or origin of a trusted key. The control script generates 128 new key pairs, produces 192 signatures and asserts 704 decisions. Compare its standard output with controls.json. For the same message a new run will generate different keys and signatures but should yield the same decision counts.

## Repeat the browser experiment

Open P033-Payment-Lab.html offline. Use 12.5 BTC to Harbor for the paper example. The automated mutation tests use a separate 3 BTC example. To rerun those tests, install the pinned dependencies with npm ci and run npm test in a copy of the folder. That replaces sample.json and results.json. The browser receipt remains unchanged. See README.md for encoding details.

## Repeat the public document checks

Read the first sixteen Base64 characters from exhibit P-033 on page 1 of reference [2]. Compare the published scan against its SHA-256 on page 2 of the paper. Run the following to check the transcription.

    node -e "console.log(Buffer.from('hQIOAxfAPINgyySW','base64').toString('hex'))"

Expected result is 85020e0317c03c8360cb2496. For the additional historical signature check, save the ASCII-armored public key from [6] as proof2 and the clear-signed release announcement from [7] as announcement.asc in a new folder beside a copy of public_check.py. Use the exact text, preserving blank lines and line breaks. Run python3 public_check.py with OpenSSL available at /usr/bin/openssl. Expected checks are True, True, False in order. The helper handles these specific public specimens only. It is not a general OpenPGP validator. These third-party materials are linked in the paper and are not bundled.

## Check an inscription copy

Compare the actual PDF payload decoded from the reveal transaction with P033-Whitepaper.pdf using cmp or SHA-256. The release digest is also listed in MANIFEST.sha256. A match alone proves file equality. Confirm the reveal transaction and its block independently with a Bitcoin node. This archive contains no receipt for an on-chain transaction.
