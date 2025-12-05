#!/usr/bin/env node

import { buildTx, getPublicKey } from './index.js';

const args = process.argv.slice(2);

// Help
if (args.includes('--help') || args.includes('-h')) {
  console.log(`
txbuilder - Build and sign Bitcoin Taproot transactions

Usage:
  txbuilder <privateKey> <publicKey> <txid> <vout> <inputAmount> [<outPubkey> <outAmount>]...

Arguments:
  privateKey    64-char hex private key for signing
  publicKey     64-char hex public key (x-only)
  txid          Input transaction ID (64-char hex)
  vout          Input transaction output index
  inputAmount   Input amount in satoshis
  outPubkey     Output public key (64-char hex)
  outAmount     Output amount in satoshis

Examples:
  # Single output
  txbuilder <privkey> <pubkey> <txid> 0 100000 <destPubkey> 99000

  # Multiple outputs
  txbuilder <privkey> <pubkey> <txid> 0 100000 <dest1> 49000 <dest2> 49000

Options:
  -h, --help      Show this help message
  -v, --version   Show version number
`);
  process.exit(0);
}

// Version
if (args.includes('--version') || args.includes('-v')) {
  const pkg = await import('./package.json', { with: { type: 'json' } });
  console.log(pkg.default.version);
  process.exit(0);
}

// Parse arguments
const privateKey = args[0];
const publicKey = args[1] || (privateKey ? getPublicKey(privateKey) : null);
const txid = args[2];
const vout = args[3] !== undefined ? parseInt(args[3]) : 0;
const inputAmount = parseInt(args[4]);

// Parse outputs (pairs of pubkey, amount)
const outputs = [];
for (let i = 5; i < args.length; i += 2) {
  const pubkey = args[i];
  const amount = parseInt(args[i + 1]);
  if (pubkey && !isNaN(amount)) {
    outputs.push({ pubkey, amount });
  }
}

// Validate minimum args
if (!privateKey || !txid || !inputAmount || outputs.length === 0) {
  console.error('Error: Missing required arguments');
  console.error('Run "txbuilder --help" for usage');
  process.exit(1);
}

try {
  const result = await buildTx({
    privateKey,
    publicKey,
    txid,
    vout,
    inputAmount,
    outputs,
  });

  // Output to stderr (debug info)
  console.error('Transaction Data:', JSON.stringify(result.txdata, null, 2));
  console.error('Your address:', result.address);
  console.error('Your txhex:');

  // Output hex to stdout (for piping)
  console.log(result.hex);
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
