/**
 * txbuilder - Build and sign Bitcoin Taproot transactions
 */

import { Address, Signer, Tx } from '@cmdcode/tapscript';

/**
 * Build and sign a Taproot transaction
 *
 * @param {Object} options - Transaction options
 * @param {string} options.privateKey - 64-char hex private key for signing
 * @param {string} options.publicKey - 64-char hex public key (x-only)
 * @param {string} options.txid - Input transaction ID
 * @param {number} options.vout - Input transaction output index
 * @param {number} options.inputAmount - Input amount in satoshis
 * @param {Array} options.outputs - Array of outputs [{pubkey, amount}]
 * @param {string} [options.network='mainnet'] - Network (mainnet, testnet, regtest)
 * @param {boolean} [options.verify=true] - Verify signature after signing
 * @returns {Promise<Object>} Transaction result {hex, txid, address}
 */
export async function buildTx(options) {
  const {
    privateKey,
    publicKey,
    txid,
    vout = 0,
    inputAmount,
    outputs,
    network = 'mainnet',
    verify = true,
  } = options;

  // Validate required fields
  if (!privateKey || !/^[0-9a-fA-F]{64}$/.test(privateKey)) {
    throw new Error('Invalid privateKey: expected 64-char hex string');
  }
  if (!publicKey || !/^[0-9a-fA-F]{64}$/.test(publicKey)) {
    throw new Error('Invalid publicKey: expected 64-char hex string');
  }
  if (!txid || !/^[0-9a-fA-F]{64}$/.test(txid)) {
    throw new Error('Invalid txid: expected 64-char hex string');
  }
  if (typeof inputAmount !== 'number' || inputAmount <= 0) {
    throw new Error('Invalid inputAmount: expected positive number');
  }
  if (!Array.isArray(outputs) || outputs.length === 0) {
    throw new Error('Invalid outputs: expected non-empty array');
  }

  // Build output scripts
  const vout_array = outputs.map(({ pubkey, amount }) => {
    if (!pubkey || !/^[0-9a-fA-F]{64}$/.test(pubkey)) {
      throw new Error('Invalid output pubkey: expected 64-char hex string');
    }
    if (typeof amount !== 'number' || amount <= 0) {
      throw new Error('Invalid output amount: expected positive number');
    }
    return {
      value: amount,
      scriptPubKey: ['OP_1', pubkey],
    };
  });

  // Create transaction
  const txdata = Tx.create({
    vin: [
      {
        txid,
        vout,
        prevout: {
          value: inputAmount,
          scriptPubKey: ['OP_1', publicKey],
        },
      },
    ],
    vout: vout_array,
  });

  // Sign the transaction
  const signature = Signer.taproot.sign(privateKey, txdata, 0);
  txdata.vin[0].witness = [signature];

  // Verify signature if requested
  if (verify) {
    await Signer.taproot.verify(txdata, 0, { throws: true });
  }

  // Encode transaction
  const encoded = Tx.encode(txdata);

  // Generate address for reference
  const address = Address.p2tr.encode(publicKey, network);

  return {
    hex: encoded.hex,
    txid: encoded.txid,
    address,
    txdata,
  };
}

/**
 * Get public key from private key
 * @param {string} privateKey - 64-char hex private key
 * @returns {string} 64-char hex public key (x-only)
 */
export function getPublicKey(privateKey) {
  return Signer.taproot.getPublicKey(privateKey);
}

/**
 * Generate a Taproot address from public key
 * @param {string} publicKey - 64-char hex public key
 * @param {string} [network='mainnet'] - Network
 * @returns {string} Bech32m address
 */
export function getAddress(publicKey, network = 'mainnet') {
  return Address.p2tr.encode(publicKey, network);
}

export default buildTx;
