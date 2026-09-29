import Wallet from '../models/Wallet.js';
import Transaction from '../models/Transaction.js';
import ApiError from '../utils/ApiError.js';

export const COIN_PRICE_PER_COIN = 10;

const getWalletDoc = async (userId, session = null) => {
  let wallet = session
    ? await Wallet.findOne({ user: userId }).session(session)
    : await Wallet.findOne({ user: userId });
  if (!wallet) {
    wallet = session
      ? await Wallet.create([{ user: userId, balance: 0, purchased: 0, earned: 0, used: 0 }], { session })
      : await Wallet.create({ user: userId, balance: 0, purchased: 0, earned: 0, used: 0 });
    if (Array.isArray(wallet)) wallet = wallet[0];
  }
  return wallet;
};

export const getWallet = async (userId) => getWalletDoc(userId);

const assertCoins = (coins) => {
  if (!Number.isFinite(coins) || coins <= 0 || coins !== Math.floor(coins)) {
    throw new ApiError(400, 'सिक्कों की संख्या सही नहीं है।');
  }
};

const addIntCounter = (target, key, value) => {
  target[key] = (Number(target[key]) || 0) + value;
  return target[key];
};

const createRecord = async ({
  userId,
  type,
  coins,
  balanceBefore,
  balanceAfter,
  description,
  refType,
  refId,
  uniqueKey,
  status,
  session,
}) => {
  const doc = {
    user: userId,
    type,
    amount: coins,
    balanceBefore,
    balanceAfter,
    status: status || 'completed',
    description: description || '',
    refType: refType || '',
    refId: refId != null ? refId : null,
    uniqueKey,
  };
  return session ? (await Transaction.create([doc], { session }))[0] : Transaction.create(doc);
};

/**
 * Credit coins into a user's wallet. Idempotent via uniqueKey — the same
 * payment/booking/... can never credit twice.
 */
export const credit = async (
  userId,
  coins,
  { type = 'EARN', description = '', refType = '', refId = null, uniqueKey = null, session = null, status = 'completed' } = {}
) => {
  if (!uniqueKey) {
    throw new ApiError(500, 'uniqueKey आवश्यक है।');
  }
  assertCoins(coins);

  const existing = session
    ? await Transaction.findOne({ uniqueKey }).session(session)
    : await Transaction.findOne({ uniqueKey });
  if (existing) {
    return { wallet: await getWallet(userId), transaction: existing, credited: false };
  }

  const wallet = await getWalletDoc(userId, session);
  const balanceBefore = wallet.balance;
  wallet.balance += coins;
  addIntCounter(wallet, 'purchased', type === 'PURCHASE' ? coins : 0);
  addIntCounter(wallet, 'earned', ['EARN', 'REWARD', 'BONUS'].includes(type) ? coins : 0);
  await wallet.save({ session });

  const transaction = await createRecord({
    userId,
    type,
    coins,
    balanceBefore,
    balanceAfter: wallet.balance,
    description,
    refType,
    refId,
    uniqueKey,
    status,
    session,
  });

  return { wallet, transaction, credited: true };
};

/**
 * Deduct coins from a user's wallet. Balance can never go negative.
 * Amount stored as a negative number in the transaction record.
 */
export const debit = async (
  userId,
  coins,
  { type = 'USE', description = '', refType = '', refId = null, uniqueKey = null, session = null, status = 'completed' } = {}
) => {
  if (!uniqueKey) {
    throw new ApiError(500, 'uniqueKey आवश्यक है।');
  }
  assertCoins(coins);

  const existing = session
    ? await Transaction.findOne({ uniqueKey }).session(session)
    : await Transaction.findOne({ uniqueKey });
  if (existing) {
    return { wallet: await getWallet(userId), transaction: existing, debited: false };
  }

  const wallet = await getWalletDoc(userId, session);
  if (wallet.balance < coins) {
    throw new ApiError(400, 'आपके पास Apply करने के लिए पर्याप्त Coins नहीं हैं।');
  }

  const balanceBefore = wallet.balance;
  wallet.balance -= coins;
  addIntCounter(wallet, 'used', coins);
  await wallet.save({ session });

  const transaction = await createRecord({
    userId,
    type,
    coins: -coins,
    balanceBefore,
    balanceAfter: wallet.balance,
    description,
    refType,
    refId,
    uniqueKey,
    status,
    session,
  });

  return { wallet, transaction, debited: true };
};

/**
 * Refund the apply-cost coins for a job/worker pair, but only if that apply was
 * actually paid for. Idempotent: repeated calls are no-ops thanks to uniqueKey.
 */
export const refundApplyCoins = async (jobId, workerId) => {
  const jobKey = String(jobId);
  const workerKey = String(workerId);
  const useTxn = await Transaction.findOne({ uniqueKey: `apply-${jobKey}-${workerKey}` });
  if (!useTxn) return null;
  const coins = Math.abs(Number(useTxn.amount));
  if (!Number.isFinite(coins) || coins <= 0) return null;
  return credit(workerKey, coins, {
    type: 'REFUND',
    description: 'आवेदन वापसी पर RozCoins',
    refType: 'application',
    refId: jobKey,
    uniqueKey: `apply-refund-${jobKey}-${workerKey}`,
  });
};

const walletService = { credit, debit, getWallet, refundApplyCoins };

export default walletService;