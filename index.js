require('dotenv').config();
const express = require('express');
const cors = require('cors');

const {onlyQorum} = require("@linealqorum/js/src/middleware/onlyQorum");
const {onlyServers} = require("@linealqorum/js/src/middleware/onlyServer");
const {userOperation} = require("@linealqorum/js/src/middleware/userOperation");
const {actionsMiddleware} = require("@linealqorum/js/src/middleware/actionsMiddleware");
const {actionMiddleware} = require("@linealqorum/js/src/middleware/actionMiddleware");
const {readStateMiddleware} = require("@linealqorum/js/src/middleware/readStateMiddleware");
const {authMachineMiddleware} = require("@linealqorum/js/src/middleware/authMachineMiddleware");
const {Mongodb} = require("@linealqorum/js/src/database/mongodb");
const {unauthorizedMiddleware} = require("@linealqorum/js/src/middleware/unauthorizeMiddleware");
const {authMiddleware} = require("@linealqorum/js/src/middleware/middleware");
const {authMiddlewareV2} = require("@linealqorum/js/src/middleware/authMiddleware");
const {deployMiddleware} = require("@linealqorum/js/src/middleware/deployMiddleware");
const {Signer} = require("@linealqorum/js/src/signer-client");
const { AuthorizedServer } = require("@linealqorum/js/src/schemas/serverWalletSchema");

// Migración: elimina el índice único heredado sobre `server` (server_1),
// que causa E11000 { server: null } porque el esquema actual usa `address`.
async function dropLegacyServerIndex() {
    const conn = mongoose.connection;

    if (conn.readyState !== 1) {
        await new Promise((resolve, reject) => {
            conn.once('open', resolve);
            conn.once('error', reject);
        });
    }

    const col = AuthorizedServer.collection;
    let indexes;
    try {
        indexes = await col.indexes();
    } catch (err) {
        if (err.code === 26 || err.codeName === 'NamespaceNotFound') return; // la colección aún no existe
        throw err;
    }

    // Solo índices cuyo campo sea `server`; nunca toca el índice de `address` ni `_id`
    const legacy = indexes.filter(i => i.key && Object.prototype.hasOwnProperty.call(i.key, 'server'));

    for (const idx of legacy) {
        try {
            await col.dropIndex(idx.name);
            console.log(`Índice heredado eliminado: ${idx.name}`);
        } catch (err) {
            if (err.code === 27 || err.codeName === 'IndexNotFound') continue; // otra instancia ya lo borró
            throw err;
        }
    }
}

const app = express();

app.use(cors());
app.use(express.json({ limit: '250mb' }));
app.use(express.urlencoded({ limit: '250mb', extended: true }));
const database = new Mongodb(process.env.MONGODB_URI);
const mongoose = database.getDatabase();
const signer = new Signer("qorum", "qorum.one");

//Identity
app.get('/wallet/server-identity', async (req, res) => {
    const serverWallet = await signer.connectMachine();
    const address = serverWallet.res.smartAccountAddress || serverWallet.smartAccountAddress;
      res.json({
          address
      });
});

app.get('/server-identities', authMiddlewareV2, async (req, res) => {
    try {
        const { genesisServer, institutionServer } = await signer.getServerIdentities();

        const all = [...genesisServer, ...institutionServer];
        const addresses = all.filter(i => i.address).map(i => i.address);
        const failed = all
            .filter(i => !i.address)
            .map(({ name, domain }) => ({ name, domain, error: 'unreachable' })); // sin HTML crudo del 502

        const unique = new Set(addresses.map(a => a.toLowerCase()));

        res.json({
            genesisServer,
            institutionServer,
            addresses,
            failed,
            duplicated: unique.size !== addresses.length,
        });
    } catch (err) {
        console.error('server-identities:', err.message);
        res.status(500).json({ error: 'No se pudo obtener las identidades' });
    }
});

app.get('/wallet', authMiddleware , (req, res) => {
    res.json({address: req.address});
});

app.get('/v2/wallet', authMiddlewareV2 , (req, res) => {
    res.json({address: req.address});
});


app.get('/wallet/unautorize/:wallet', unauthorizedMiddleware, (req, res) => {
    res.json({wallet: req.wallet});
});

app.post('/deploy', deployMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.receipt });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

//Lineal Institution
app.post('/institution/set-token-support', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

//Lineal Institution
app.post('/institution/set-token-support', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/set-pair-token', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/set-citizens-address', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/create-subaccount', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/move-founds-to-subaccount', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/move-founds-to-bank', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/realease-from-bank', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/mint-tender', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/mint-profile', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/update-identity-score', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/set-description', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/get-directiva', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/get-subaccounts', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/get-institution-bank', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/get-institution-tender', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/get-identity', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/get-rewards-accoun-id', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/get-bank-tokens', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/institution/get-account-balances', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

//Lineal Bank
app.post('/bank/is-token-supported', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/deposit', userOperation, async (req, res) => {
    // Agrega tu lógica acá
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/release-from-my-account', userOperation, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/move-from-my-account', userOperation, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/get-account-balances', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/move-founds-to-bank', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/account-of', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/realease-from-bank', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/interbank-transfer-from-my-account', userOperation, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/account-balance', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/account-balances-all', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/token-list', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/total-reserve-balance', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/release-pre-sale', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/bank/total-reserve-balance', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

// Lineal Citizens
app.post('/citizens/get-profile', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/citizens/get-profile-by-token', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/citizens/get-token-counter', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/citizens/get-reputation', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/citizens/sub-account-of', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/citizens/token-uri', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/citizens/get-profile-by-token', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.results });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

// Lineal Liquidity
app.post('/liquidity/pause', readStateMiddleware, async (req, res) => {
  try {
    return res.status(201).json({ success: true, result: req.doc });
  } catch (err) {
    console.error('error:', err);
    return res.status(500).json({ error: err.message });
  }
});

app.post('/liquidity/unpause', readStateMiddleware, async (req, res) => {
  try {
    return res.status(201).json({ success: true, result: req.doc });
  } catch (err) {
    console.error('error:', err);
    return res.status(500).json({ error: err.message });
  }
});

app.post('/liquidity/launch-seed', onlyServers, async (req, res) => {
  try {
    return res.status(201).json({ success: true, result: req.doc });
  } catch (err) {
    console.error('error:', err);
    return res.status(500).json({ error: err.message });
  }
});

app.post('/liquidity/launch-pre-seed', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/liquidity/withdraw-unsold-token', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

//Lineal Milestones
app.post('/milestones/cancel-milestone', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/milestones/vote', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/milestones/finalice', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/milestones/idp', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/milestones/milestone-count', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

// Lineal Router
app.post('/router/set-fee-splitter', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/router/set-distribuiton', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/router/pause', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/router/unpause', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/router/distribute-revenue', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/router/get-receipts-count', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/router/get-all-receipts', onlyServers, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/set-distribuiton', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

//LinealSeed
app.post('/seed/buy', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/finalize', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/claim', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/refund', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/withdraw-funds', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/withdraw-unsold-tokens', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/claimable', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/claimable', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/total-raised', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/total-sold', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/total-claimed', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});


app.post('/seed/finalized', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/succesfull', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/contributed', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/purshased', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/seed/claimed', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

//LinealToken
app.post('/token/pause', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/unpause', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/set-white-list', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/set-black-list', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/launch-pre-seed', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/launch-seed', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/set-daily-limits', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/set-reserve-bank', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/recovery-funds', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/transfer', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/transfer-from', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/approve', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/balance-of', readStateMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/allowance', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/total-supply', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/get-circulating-supply', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/is-white-listed', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/is-black-listed', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/get-daily-transfer-volume', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/get-daily-mint-burn-volume', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/get-mint-history-length', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.post('/token/get-burn-history-length', onlyQorum, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

// Actions Records
app.get('/actions/:contractName/:contractAddress', actionsMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

app.get('/action/:contractName/:id', actionMiddleware, async (req, res) => {
    try {
        return res.status(201).json({ success: true, result: req.doc });
    } catch (err) {
        console.error('error:', err);
        return res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 3000;

(async () => {
    try {
        await dropLegacyServerIndex();
    } catch (err) {
        // No bloquea el arranque; el middleware seguirá fallando hasta que se elimine el índice
        console.error('No se pudo eliminar el índice heredado:', err.message);
    }
    app.listen(PORT, '0.0.0.0', () => console.log(`Instituciones escuchando en ${PORT}`));
})();