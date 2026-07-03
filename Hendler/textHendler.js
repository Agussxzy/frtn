const createUser = require("../module/createUser.js");
const { isOwner } = require("../module/validasi.js");
const axios = require("axios");
const fs = require("fs");
const path = require("path");

const { countUsers, countUsersThisMonth } = require("../module/Statistik.js");
const {
	clearUserStep,
	getlastMesage_id,
	setlastMesage_id
} = require("../module/Session.js");
const akun = require("../model/Account.js");
const User = require("../model/User.js");
const Server = require("../model/Server.js");
const CHANNEL_ID = -1003157492398;
async function checkJoin(bot, userId) {
	try {
		const res = await bot.getChatMember(CHANNEL_ID, userId);
		const status = res.status;
		console.log(status);
		return (
			status === "member" ||
			status === "administrator" ||
			status === "creator"
		);
	} catch (e) {
		return false;
	}
}

async function addPremiumDays(user, days = 30) {
  const now = new Date();

  let baseDate =
    user.premium && user.premium_exp && user.premium_exp > now
      ? user.premium_exp
      : now;

  user.premium = true;
  user.premium_exp = new Date(
    baseDate.getTime() + days * 24 * 60 * 60 * 1000
  );

  await user.save();
}

async function checkReferralReward(user) {
  const total = user.referral_count;
  const rewarded = user.referral_rewarded;

  // hitung kelipatan 5 terbaru
  const milestone = Math.floor(total / 5) * 5;

  if (milestone > rewarded && milestone >= 5) {
    await addPremiumDays(user, 30);
    user.referral_rewarded = milestone;
    await user.save();

    return milestone;
  }

  return null;
}

module.exports = bot => {

	bot.onText(/\/start(?:\s+(\d+))?/, async (msg, match) => {
  const userId = msg.from.id;
  const chatId = msg.chat.id;
  const refId = match[1]; // ✅ aman
  const lastMesage_id = getlastMesage_id();
  const name = msg.from.first_name || "undefined";

  const joined = await checkJoin(bot, userId);

  const username = msg.from.username
    ? `@${msg.from.username}`
    : "Anda belum membuat username";

  // ===== WAJIB JOIN CHANNEL (SEBELUM REFERRAL) =====

  // ===== CREATE USER =====
  let user = await User.findByPk(userId);

  if (!user) {
    user = await User.create({
      user_id: userId,
      username
    });

    // ===== PROSES REFERRAL (ANTI DOUBEL) =====
    if (refId && refId !== String(userId)) {
      const refUser = await User.findByPk(refId);

      if (refUser && !user.referrer_id) {
        user.referrer_id = refId;
        await user.save();

        await refUser.increment("referral_count");

        const updatedRef = await User.findByPk(refId);
        const milestone = await checkReferralReward(updatedRef);

        bot.sendMessage(
          refId,
          milestone
            ? `🎉 Referral kamu mencapai ${milestone}!\nPremium bertambah +30 hari 🎁`
            : `👥 Referral bertambah!\nTotal: ${updatedRef.referral_count}`
        );
      }
    }
  }

  // ===== HAPUS PESAN LAMA =====
  try {
    if (lastMesage_id[userId]) {
      await bot.deleteMessage(chatId, lastMesage_id[userId]);
    }
  } catch {}
  if (!joined) {
    return bot.sendMessage(
      userId,
      `⚠️ Kamu harus join channel dulu untuk menggunakan bot ini.\n\nSetelah join, kirim ulang /start`,
      {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "Join Channel",
                url: "https://t.me/galangStar"
              }
            ]
          ]
        }
      }
    );
  }
  const status = user.premium ? "Premium" : "Free";
  clearUserStep(userId);

  const quote = await axios.get(
    "https://quotes.liupurnomo.com/api/quotes/random"
  );

  const sent = await bot.sendMessage(
    chatId,
    `Welcome to GalangBot\n
🗒️ quote:
<pre>${quote.data.data.text}</pre>

<b>Info User:</b>
🆔 ID: <code>${userId}</code>
👤 Name: ${name}
📊 Status: ${status}
📛 Username: ${username}

<b>Please select the menu:</b>`,
    {
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [
          [
            { text: "Premium Servers", callback_data: "premiumServers" }
          ],
          [
            { text: "Free Servers", callback_data: "freeServers" }
          ],
          [
            { text: "💰 Top Up", callback_data: "topUp" },
              { text: "👥 Undang Teman", callback_data: "inviteFriend" }
          ]
        ]
      }
    }
  );

  setlastMesage_id(userId, sent.message_id);
});

	bot.onText(/\/ownerp/, async msg => {
		const userId = msg.from.id;
		const chatId = msg.chat.id;
		const lastMesage_id = getlastMesage_id();
		if (!isOwner(userId)) {
			bot.sendMessage(chatId, "Anda tidak memiliki akses!");
			return;
		}
		try {
			if (lastMesage_id[userId]) {
				bot.deleteMessage(chatId, lastMesage_id[userId]);
			}
		} catch (err) {
			return;
		}
		clearUserStep(userId);
		const sent = await bot.sendMessage(chatId, `Owner panel:`, {
			reply_markup: {
				inline_keyboard: [
					[
						{
							text: "Upload Acount",
							callback_data: "owner_uploadAcount"
						},
						{
							text: "Broadcash",
							callback_data: "owner_bc"
						}
					]
				]
			}
		});
		setlastMesage_id(userId, sent.message_id);
	});

	bot.onText(/\/statistik/, async msg => {
		const userId = msg.from.id;
		const chatId = msg.chat.id;
		if (!isOwner(userId)) {
			bot.sendMessage(chatId, "Anda tidak memiliki akses!");
			return;
		}
		const countUser = await countUsers();
		const countUsersThisMont = await countUsersThisMonth();

		const message = `📊 Statistik Bot Saat Ini

👥 Total pengguna: ${countUser}
🗓️ Pengguna baru bulan ini: ${countUsersThisMont}

Terima kasih sudah menggunakan bot ini 💙`;
		bot.sendMessage(chatId, message);
	});

	bot.onText(/\/admin/, async (msg) => {
		const userId = msg.from.id;
		const chatId = msg.chat.id;
		if (!isOwner(userId)) {
			return bot.sendMessage(chatId, "Anda tidak memiliki akses!");
		}
		const text = `📋 <b>Menu Admin</b>

👤 <code>/addprem &lt;userId&gt; &lt;hari&gt;</code>
   Tambah premium user

📊 <code>/statistik</code>
   Statistik bot

📂 <code>/getdata</code>
   Export semua data user

🖥️ <code>/addserver &lt;nama&gt; &lt;baseUrl&gt; &lt;port&gt;</code>
   Tambah server premium

🗑️ <code>/delserver &lt;id&gt;</code>
   Hapus server premium

📋 <code>/listservers</code>
   Daftar server premium

⚙️ <code>/setexpiry &lt;serverId&gt; &lt;hari1,hari2,...&gt;</code>
   Atur opsi expiry server

💰 <code>/setprice &lt;serverId&gt; &lt;hari&gt; &lt;harga&gt;</code>
   Atur harga per expiry (contoh: /setprice 1 30 15000)

💳 <code>/addsaldo &lt;userId&gt; &lt;jumlah&gt;</code>
   Tambah saldo user manual

⚙️ <code>/ownerp</code>
   Panel owner (upload akun, broadcast)`;
		bot.sendMessage(chatId, text, { parse_mode: "HTML" });
	});

 bot.onText(/\/addprem (\d+) (\d+)/, async (msg, match) => {
		const targetId = match[1]
		const userId = msg.from.id;
		const day = Number(match[2])
		const chatId = msg.chat.id;
		if (!isOwner(userId)) {
			bot.sendMessage(chatId, "Anda tidak memiliki akses!");
			return;
		}
		const user = await User.findByPk(targetId);
		if (!user) return bot.sendMessage(chatId, "user tidak di temukan");
		addPremiumDays(user, day)
		bot.sendMessage(chatId, `Berhasil add premium ${userId}`);
		bot.sendMessage(targetId, `Selamat Anda telah menjadi premium selama ${day} day`);
	});
	
	bot.onText(/\/addserver (.+) (.+) (.+)/, async (msg, match) => {
		const userId = msg.from.id;
		const chatId = msg.chat.id;
		if (!isOwner(userId)) {
			return bot.sendMessage(chatId, "Anda tidak memiliki akses!");
		}
		const name = match[1];
		const baseUrl = match[2];
		const port = match[3];
		try {
			await Server.create({ name, baseUrl, port });
			bot.sendMessage(chatId, `✅ Server "${name}" berhasil ditambahkan`);
		} catch (err) {
			bot.sendMessage(chatId, "❌ Gagal menambahkan server");
			console.error(err);
		}
	});

	bot.onText(/\/delserver (\d+)/, async (msg, match) => {
		const userId = msg.from.id;
		const chatId = msg.chat.id;
		if (!isOwner(userId)) {
			return bot.sendMessage(chatId, "Anda tidak memiliki akses!");
		}
		const id = match[1];
		try {
			const server = await Server.findByPk(id);
			if (!server) return bot.sendMessage(chatId, "Server tidak ditemukan");
			await server.destroy();
			bot.sendMessage(chatId, `✅ Server "${server.name}" berhasil dihapus`);
		} catch (err) {
			bot.sendMessage(chatId, "❌ Gagal menghapus server");
			console.error(err);
		}
	});

	bot.onText(/\/listservers/, async (msg) => {
		const userId = msg.from.id;
		const chatId = msg.chat.id;
		if (!isOwner(userId)) {
			return bot.sendMessage(chatId, "Anda tidak memiliki akses!");
		}
		try {
			const servers = await Server.findAll();
			if (servers.length === 0) return bot.sendMessage(chatId, "Belum ada server.");
			let text = "📋 Daftar Server:\n\n";
			servers.forEach(s => {
				text += `🆔 ${s.id} — ${s.name}\n   ${s.baseUrl}:${s.port}\n\n`;
			});
			bot.sendMessage(chatId, text);
		} catch (err) {
			bot.sendMessage(chatId, "❌ Gagal mengambil data server");
			console.error(err);
		}
	});

	bot.onText(/\/setexpiry (\d+) (.+)/, async (msg, match) => {
		const userId = msg.from.id;
		const chatId = msg.chat.id;
		if (!isOwner(userId)) {
			return bot.sendMessage(chatId, "Anda tidak memiliki akses!");
		}
		const serverId = match[1];
		const days = match[2];
		try {
			const server = await Server.findByPk(serverId);
			if (!server) return bot.sendMessage(chatId, "Server tidak ditemukan");
			server.expiries = days;
			await server.save();
			bot.sendMessage(chatId, `✅ Expiry server "${server.name}" diubah ke: ${days}`);
		} catch (err) {
			bot.sendMessage(chatId, "❌ Gagal mengubah expiry");
			console.error(err);
		}
	});

	bot.onText(/\/setprice (\d+) (\d+) (\d+)/, async (msg, match) => {
		const userId = msg.from.id;
		const chatId = msg.chat.id;
		if (!isOwner(userId)) {
			return bot.sendMessage(chatId, "Anda tidak memiliki akses!");
		}
		const serverId = match[1];
		const days = match[2];
		const amount = match[3];
		try {
			const server = await Server.findByPk(serverId);
			if (!server) return bot.sendMessage(chatId, "Server tidak ditemukan");
			const prices = server.prices ? JSON.parse(server.prices) : {};
			prices[days] = amount;
			server.prices = JSON.stringify(prices);
			await server.save();
			bot.sendMessage(chatId, `✅ Harga ${days} hari di server "${server.name}" diubah ke: Rp${amount.toLocaleString("id-ID")}`);
		} catch (err) {
			bot.sendMessage(chatId, "❌ Gagal mengubah harga");
			console.error(err);
		}
	});

	bot.onText(/\/addsaldo (\d+) (\d+)/, async (msg, match) => {
		const userId = msg.from.id;
		const chatId = msg.chat.id;
		if (!isOwner(userId)) {
			return bot.sendMessage(chatId, "Anda tidak memiliki akses!");
		}
		const targetId = match[1];
		const amount = Number(match[2]);
		try {
			const u = await User.findByPk(targetId);
			if (!u) return bot.sendMessage(chatId, "User tidak ditemukan");
			u.balance += amount;
			await u.save();
			bot.sendMessage(chatId, `✅ Saldo user ${targetId} bertambah Rp${amount.toLocaleString("id-ID")}`);
		} catch (err) {
			bot.sendMessage(chatId, "❌ Gagal menambah saldo");
			console.error(err);
		}
	});

	bot.onText(/\/getdata/, async (msg) => {
  const userId = msg.from.id;
  const chatId = msg.chat.id;

  if (!isOwner(userId)) {
    return bot.sendMessage(chatId, "Anda tidak memiliki akses!");
  }
  
  /*const user = await User.findOne({
  where: { user_id: "6992387770" }
});

if (!user) {
  console.log("User tidak ditemukan");
} else {
  await user.destroy();
  console.log("User berhasil dihapus");
}
*/

  try {
    // ambil data dari DB
    const data = await User.findAll({ raw: true });

    // path file sementara
    const fileName = `data_user_${Date.now()}.json`;
    const filePath = path.join(__dirname, fileName);

    // ubah data jadi file
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));

    // kirim file ke user
    await bot.sendDocument(chatId, filePath, {
      caption: "📂 Data user"
    });

    // hapus file setelah dikirim
    fs.unlinkSync(filePath);

  } catch (err) {
    console.error(err);
    bot.sendMessage(chatId, "❌ Gagal mengirim data");
  }
});
};