const getAkunRandom = require("../module/getAkun.js");
const isowner = require("../module/validasi.js");
const broadcash = require("../module/bc.js");
const createAcount = require("../module/UploadAcount.js");
const getDate = require("../module/Date.js");
const user = require("../model/User.js");
const Server = require("../model/Server.js");
const baseUrlApi = process.env.baseUrl;
const baseUrlFree = process.env.baseUrlfree;
const port = process.env.port;
const axios = require("axios");
const payApi = process.env.payApi;
const {
	clearUserStep,
	setUserStep,
	getUserStep,
	getlastMesage_id,
	setlastMesage_id,
 setJeda,
	getJeda
} = require("../module/Session.js");
const API_COOLDOWN = 24 * 60 * 60 * 1000; // 24 jam
function formatRupiahRp(angka) {
	return "Rp " + angka.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
module.exports = bot => {
	bot.on("callback_query", async query => {
		const lastMesageid = getlastMesage_id();
		const userstep = getUserStep();
		const username = query.from.username;
		const apiLimit = getJeda()
		const chatId = query.message.chat.id;
		const userId = query.from.id;
		const messageId = query.message.message_id;

		if (query.data.startsWith("owner_")) {
			clearUserStep(userId);
			const promt = query.data.replace("owner_", "");
			console.log(promt);
			switch (promt) {
				case "bc":
					broadcash.start(bot, userId)
					break;
				case "uploadAcount":
					bot.editMessageText("Masukan detail akun", {
						chat_id: chatId,
						message_id: lastMesageid[userId]
					});
					setUserStep(userId, { step: "inptAcount" });
					break;
				default:
			}
		}
		
		if (query.data === "inviteFriend") {
		  try {
		  const dataUser = await user.findByPk(userId);
		  const total = dataUser.referral_count || 0;
          const rewarded = dataUser.referral_rewarded || 0;

          const nextTarget = Math.floor(total / 5) * 5 + 5;
          const remaining = nextTarget - total;
		  await bot.deleteMessage(chatId, messageId)
		  const sent = await bot.sendMessage(
      query.message.chat.id,
      `👥 <b>Undang teman & dapatkan premium!</b>

<b>🔗 Link referral kamu:</b>
<code>https://t.me/GalangStartbot?start=${userId}</code>
      
📊 <b>Statistik Referral Kamu</b>

👥 Total referral: <b>${total}</b>
🎁 Referral terhitung: <b>${rewarded}</b>

🏆 Reward:
• 5 referral = Premium +30 hari
• Berlaku kelipatan ♻️

🎯 Target berikutnya:
${remaining > 0
      ? `Butuh <b>${remaining}</b> referral lagi`
      : `🎉 Target tercapai!`
    }`,
      { parse_mode: "HTML", reply_markup: {
								inline_keyboard: [
									[
										{
											text: "🏆 Leaderboard",
											callback_data: "refLeaderboard"
										},
										{
	  text: "💳 Kirim undangan",
											url: `http://t.me/share/url?url=https://t.me/GalangStartbot?start=${userId}&text=Bot%20free%20ssh%20and%20V2ray%20gratis%21%0A`                           }
									]
								]
							} }
    );
    setlastMesage_id(userId, sent.message_id);
		  } catch (e) {
		    console.log(e)
		    bot.sendMessage(
					chatId,
					"Terjadi kesalahan server.Silahkan hubunggi admin"
				);
		  }
  }
  
  if (query.data == "refLeaderboard") {
    try {
    await bot.deleteMessage(chatId, lastMesageid[userId])
  const leaderboard = await user.findAll({
    where: {
      referral_count: {
        [require("sequelize").Op.gt]: 0
      }
    },
    order: [["referral_count", "DESC"]],
    limit: 10
  });

  if (leaderboard.length === 0) {
    return bot.sendMessage(
      chatId,
      "🏆 <b>Leaderboard Referral</b>\n\nBelum ada referral.",
      { parse_mode: "HTML" }
    );
  }

  let text = "🏆 <b>Leaderboard Referral</b>\n\n";

  leaderboard.forEach((u, i) => {
    const medal =
      i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;

    text += `${medal} <b>${u.user_id}</b>\n`;
    text += `   👥 ${u.referral_count} referral\n\n`;
  });

  text += "🔥 Ajak teman dan masuk leaderboard!";

  const sent = await bot.sendMessage(chatId, `<blockquote>${text}</blockquote>`, {
    parse_mode: "HTML"
  });
  setlastMesage_id(userId, sent.message_id);
  bot.answerCallbackQuery(chatId);
    } catch (e) {
    console.log(e)
    }

	}
		if (query.data == "getSSHPrem") {
			try {
				await bot.deleteMessage(chatId, lastMesageid[userId]);
				const users = await user.findOne({ where: userId });
				if (!users.premium) {
					const sent = await bot.sendMessage(
						chatId,
						`Fitur ini hanya untuk pengguna *Premium*.

*Dengan Premium kamu bisa:*
• unlimited create ssh/v2ray premium
• server stabil
• masa aktif ssh/v2ray 7 hari

*Ketik tombol di bawah untuk upgrade* ✨`,
						{
							parse_mode: "Markdown",
							reply_markup: {
								inline_keyboard: [
									[
										{
											text: "Upgrade PREMIUM 30 DAY",
											callback_data: "buyPrem30"
										}
									]
								]
							}
						}
					);
					setlastMesage_id(userId, sent.message_id);
					return;
				}
				const body = {
					user: `prem-ssh-${userId}`,
					password: Math.random().toString(36).substring(2, 10),
					ip: "2",
					exp: "30"
				};
				const res = await axios.post(
					`${baseUrlApi}:${port}/api/ssh/create`,
					body
				);
				const raw = res.data.data;
				const message = raw.replace(/\\n/g, "\n");

				bot.sendMessage(chatId, message, {
					parse_mode: "HTML",
					disable_web_page_preview: true
				});
			} catch (err) {
				console.log("gagal get ssh premium: " + err);
				bot.sendMessage(
					chatId,
					"Terjadi kesalahan server.Silahkan hubunggi admin"
				);
			}
		}
		if (query.data == "getV2RAYPrem") {
			try {
				await bot.deleteMessage(chatId, lastMesageid[userId]);
				console.log(user);
				const users = await user.findOne({ where: userId });
				if (!users.premium) {
					const sent = await bot.sendMessage(
						chatId,
						`Fitur ini hanya untuk pengguna *Premium*.

*Dengan Premium kamu bisa:*
• unlimited create ssh/v2ray premium
• server stabil
• masa aktif ssh/v2ray 7 hari

*Ketik tombol di bawah untuk upgrade* ✨`,
						{
							parse_mode: "Markdown",
							reply_markup: {
								inline_keyboard: [
									[
										{
											text: "BUY PREMIUM 30 DAY",
											callback_data: "buyPrem30"
										}
									]
								]
							}
						}
					);
					setlastMesage_id(userId, sent.message_id);
					return;
				}
				const body = {
					user: `prem-vm-${userId}`,
					kouta: "900",
					ip: "2",
					exp: "30"
				};
				const res = await axios.post(
					`${baseUrlApi}:${port}/api/vmess/create`,
					body
				);
				const raw = res.data.data;
				const message = raw.replace(/\\n/g, "\n");

				bot.sendMessage(chatId, message, {
					parse_mode: "HTML",
					disable_web_page_preview: true
				});
			} catch (err) {
				console.log("gagal get ssh premium: " + err);
				bot.sendMessage(
					chatId,
					"Terjadi kesalahan server.Silahkan hubunggi admin"
				);
			}
		}

		if (query.data == "buyPrem") {
			try {
				await bot.deleteMessage(chatId, lastMesageid[userId]);
				const users = await user.findOne({ where: userId });
				if (!users.premium) {
					const sent = await bot.sendMessage(
						chatId,
						`Fitur ini hanya untuk pengguna *Premium*.

*Dengan Premium kamu bisa:*
• unlimited create ssh/v2ray premium
• server stabil
• masa aktif ssh/v2ray 7 hari

*Ketik tombol di bawah untuk upgrade* ✨`,
						{
							parse_mode: "Markdown",
							reply_markup: {
								inline_keyboard: [
									[
										{
											text: "Upgrade PREMIUM 30 DAY",
											callback_data: "buyPrem30"
										}
									]
								]
							}
						}
					);
					setlastMesage_id(userId, sent.message_id);
					return;
				}
				const sent = await bot.sendMessage(
					chatId,
					"Anda sudah menjadi premium"
				);
				setlastMesage_id(userId, sent.message_id);
			} catch (err) {
				console.error("Error:", err);
				bot.sendMessage(chatId, "Terjadi kesalahan server.");
			}
		}
		if (query.data == "buyPrem30") {
			try {
			    const users = await user.findOne({ where: userId });
				if (!users.premium) {
				await bot.deleteMessage(chatId, messageId);
				const res = await axios.get(
					"https://api.adijayavpn.cloud/api/deposit",
					{
						params: {
							amount: 5000,
							apikey: payApi
						}
					}
				);
				bot.deleteMessage(chatId, messageId);
				const sent = await bot.sendPhoto(
					chatId,
					res.data.data.qris_url,
					{
						caption: `Invoice Pembayaran Berhasil Dibuat

Order Id: ${res.data.data.transaction_id}
Jumlah: ${formatRupiahRp(res.data.data.total_amount)}

Silakan scan QRIS di atas untuk menyelesaikan pembayaran, expired dalam 8 menit..`
					}
				);
				const startTime = Date.now();
				const timeout = 8 * 60 * 1000;
				while (Date.now() - startTime < timeout) {
					try {
						const result = await axios.get(
							"https://api.adijayavpn.cloud/api/status/payment",
							{
								params: {
									transaction_id:
										res.data.data.transaction_id,
									apikey: payApi
								}
							}
						);
						console.log(result);

						if (result.data.paid) {
							await user.update(
								{
									premium: true,
									premium_exp: new Date(
										Date.now() + 30 * 24 * 60 * 60 * 1000
									)
								},
								{ where: { user_id: userId } }
							);
							bot.deleteMessage(chatId, sent.message_id);
							bot.sendMessage(
								chatId,
								`🎉 *Selamat!*  
Status kamu menjadi *Premium* 🎉

🔥 Fitur yang sekarang bisa kamu gunakan:
• unlimited create ssh/v2ray Premium  

📅 Masa aktif: *30 hari*  
🔐 Terima kasih sudah mendukung bot ini!`,
								{
									parse_mode: "Markdown"
								}
							);
							return;
						}
						await new Promise(resolve => setTimeout(resolve, 3000));
					} catch (err) {
						console.error("Error:", err);
					}
				}
				await bot.deleteMessage(userId, sent.message_id);
				bot.sendMessage(
					userId,
					"Timeout: Pembayaran tidak diterima dalam 8 menit"
				);
				return;
			    }
			    const sent = await bot.sendMessage(
					chatId,
					"Anda sudah menjadi premium"
				);
				setlastMesage_id(userId, sent.message_id);
			} catch (err) {
				console.error("Error:", err);
				bot.sendMessage(
					chatId,
					"Terjadi kesalahan server, Silakan hubunggi admin"
				);
			}
		}

		if (query.data === "freeServers") {
  try {
    await bot.deleteMessage(chatId, lastMesageid[userId]);
    const sent = await bot.sendMessage(chatId, "Pilih server gratis:", {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "SSH", callback_data: "getSSH" },
            { text: "V2RAY", callback_data: "getV2RAY" }
          ],
          [
            { text: "« Kembali", callback_data: "mainMenu" }
          ]
        ]
      }
    });
    setlastMesage_id(userId, sent.message_id);
  } catch (e) {
    console.log(e);
  }
}

		if (query.data === "topUp") {
  try {
    await bot.deleteMessage(chatId, lastMesageid[userId]);
    const amounts = [5000, 10000, 25000, 50000, 100000];
    const keyboard = [];
    const row = [];
    amounts.forEach((a, i) => {
      row.push({ text: formatRupiahRp(a), callback_data: `topUp_${a}` });
      if (row.length === 3 || i === amounts.length - 1) {
        keyboard.push([...row]);
        row.length = 0;
      }
    });
    keyboard.push([{ text: "« Kembali", callback_data: "mainMenu" }]);
    const sent = await bot.sendMessage(chatId, "Pilih nominal top-up:", {
      reply_markup: { inline_keyboard: keyboard }
    });
    setlastMesage_id(userId, sent.message_id);
  } catch (e) {
    console.log(e);
  }
}

		if (query.data.startsWith("topUp_") && !isNaN(Number(query.data.replace("topUp_", "")))) {
  const amount = Number(query.data.replace("topUp_", ""));
  try {
    await bot.deleteMessage(chatId, lastMesageid[userId]);

    const res = await axios.get("https://api.adijayavpn.cloud/api/deposit", {
      params: { amount, apikey: payApi }
    });

    const sent = await bot.sendPhoto(chatId, res.data.data.qris_url, {
      caption: `🧾 Invoice Top-Up\n\nOrder ID: ${res.data.data.transaction_id}\nJumlah: ${formatRupiahRp(res.data.data.total_amount)}\n\nSilakan scan QRIS di atas untuk menyelesaikan pembayaran.`
    });

    const startTime = Date.now();
    const timeout = 8 * 60 * 1000;
    while (Date.now() - startTime < timeout) {
      try {
        const result = await axios.get("https://api.adijayavpn.cloud/api/status/payment", {
          params: { transaction_id: res.data.data.transaction_id, apikey: payApi }
        });

        if (result.data.paid) {
          const u = await user.findByPk(userId);
          if (u) {
            u.balance += amount;
            await u.save();
          }
          await bot.deleteMessage(chatId, sent.message_id);
          await bot.sendMessage(chatId, `✅ Top-up berhasil!\n💰 Saldo: ${formatRupiahRp(u ? u.balance : amount)}`);
          return;
        }
        await new Promise(resolve => setTimeout(resolve, 3000));
      } catch (err) {
        console.error("Error:", err);
      }
    }

    await bot.deleteMessage(chatId, sent.message_id);
    bot.sendMessage(chatId, "⏳ Waktu pembayaran habis.");
  } catch (err) {
    console.error(err);
    bot.sendMessage(chatId, "❌ Gagal memproses top-up. Silakan hubungi admin.");
  }
}

		if (query.data === "premiumServers") {
  try {
    await bot.deleteMessage(chatId, lastMesageid[userId]);
    const servers = await Server.findAll();
    const keyboard = servers.map(s => [{
      text: `🖥️ ${s.name}`,
      callback_data: `server_${s.id}`
    }]);
    keyboard.push([{ text: "« Kembali", callback_data: "mainMenu" }]);
    const sent = await bot.sendMessage(chatId, "Pilih server:", {
      reply_markup: { inline_keyboard: keyboard }
    });
    setlastMesage_id(userId, sent.message_id);
  } catch (e) {
    console.log(e);
  }
}

		if (query.data === "mainMenu") {
  try {
    await bot.deleteMessage(chatId, lastMesageid[userId]);
    const sent = await bot.sendMessage(chatId, "Welcome to GalangBot\n\nSilakan pilih menu:", {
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
    });
    setlastMesage_id(userId, sent.message_id);
  } catch (e) {
    console.log(e);
  }
}

		if (query.data.startsWith("server_")) {
  const serverId = query.data.replace("server_", "");
  try {
    await bot.deleteMessage(chatId, lastMesageid[userId]);
    const server = await Server.findByPk(serverId);
    if (!server) return bot.sendMessage(chatId, "Server tidak ditemukan");
    const sent = await bot.sendMessage(chatId, `Pilih tipe akun untuk ${server.name}:`, {
      reply_markup: {
        inline_keyboard: [
          [{ text: "🚀 SSH", callback_data: `serverAcc_${serverId}_ssh` }],
          [{ text: "📡 VMess", callback_data: `serverAcc_${serverId}_vmess` }],
          [{ text: "🔗 VLESS", callback_data: `serverAcc_${serverId}_vless` }],
          [{ text: "🛡️ Trojan", callback_data: `serverAcc_${serverId}_trojan` }],
          [{ text: "« Kembali", callback_data: "premiumServers" }]
        ]
      }
    });
    setlastMesage_id(userId, sent.message_id);
  } catch (e) {
    console.log(e);
  }
}

		if (query.data.startsWith("serverAcc_") && !query.data.includes("Exp_")) {
  try {
    const parts = query.data.replace("serverAcc_", "").split("_");
    const serverId = parts[0];
    const type = parts[1];
    const server = await Server.findByPk(serverId);
    if (!server) return bot.sendMessage(chatId, "Server tidak ditemukan");

    await bot.deleteMessage(chatId, lastMesageid[userId]);

    const prices = server.prices ? JSON.parse(server.prices) : {};
    const expiries = server.expiries.split(",").filter(Boolean);
    const keyboard = [];
    const row = [];
    expiries.forEach((d, i) => {
      const price = prices[d] ? `Rp${Number(prices[d]).toLocaleString("id-ID")}` : "";
      row.push({ text: `${d} Hari${price ? ` (${price})` : ""}`, callback_data: `serverAccExp_${serverId}_${type}_${d}` });
      if (row.length === 3 || i === expiries.length - 1) {
        keyboard.push([...row]);
        row.length = 0;
      }
    });
    keyboard.push([{ text: "« Kembali", callback_data: `server_${serverId}` }]);

    const sent = await bot.sendMessage(chatId, `Pilih masa berlaku untuk ${type.toUpperCase()}:`, {
      reply_markup: { inline_keyboard: keyboard }
    });
    setlastMesage_id(userId, sent.message_id);
  } catch (e) {
    console.log(e);
  }
}

		if (query.data.startsWith("serverAccExp_")) {
  try {
    const parts = query.data.replace("serverAccExp_", "").split("_");
    const serverId = parts[0];
    const type = parts[1];
    const exp = parts[2];

    await bot.deleteMessage(chatId, lastMesageid[userId]);

    const server = await Server.findByPk(serverId);
    const prices = server?.prices ? JSON.parse(server.prices) : {};
    const price = Number(prices[exp]) || 0;

    if (price > 0) {
      const u = await user.findByPk(userId);
      if (!u || u.balance < price) {
        const sent = await bot.sendMessage(chatId,
          `⚠️ Saldo tidak cukup!\n\n💰 Saldo: ${formatRupiahRp(u ? u.balance : 0)}\n💳 Harga: ${formatRupiahRp(price)}\n\nSilakan top-up melalui menu utama.`, {
          reply_markup: {
            inline_keyboard: [
              [{ text: "💰 Top Up", callback_data: "topUp" }],
              [{ text: "« Kembali", callback_data: `serverAcc_${serverId}_${type}` }]
            ]
          }
        });
        setlastMesage_id(userId, sent.message_id);
        return;
      }
    }

    setUserStep(userId, { step: "premAccUser", data: { serverId, type, exp } });
    const sent = await bot.sendMessage(chatId, "Masukkan username:");
    setlastMesage_id(userId, sent.message_id);
  } catch (e) {
    console.log(e);
  }
}

		if (query.data == "getSSH") {
  // hapus pesan lama
  try {
    if (lastMesageid[userId]) {
      await bot.deleteMessage(chatId, lastMesageid[userId]);
    }
  } catch {}

  const now = Date.now();
  if (!apiLimit[userId]) {
  apiLimit[userId] = {};
  }
  const last = apiLimit[userId].ssh || 0;
  const canUseAPI = (now - last) >= API_COOLDOWN;
  console.log(last)

  // ======================
  // 1️⃣ JIKA KENA LIMIT → STOP (API MASIH HIDUP)
  // ======================
  if (!canUseAPI) {
    const sisa = API_COOLDOWN - (now - last);
    const jam = Math.ceil(sisa / (1000 * 60 * 60));

    await bot.sendMessage(
      chatId,
      `⏳ Anda telah mencapai limit hari ini.\nSilakan tunggu ± ${jam} jam`
    );
    return; // ⛔ STOP DI SINI
  }

  // ======================
  // 2️⃣ COBA API
  // ======================
  try {
    const body = {
      user: `free-ssh-${userId}`,
      password: Math.random().toString(36).substring(2, 10),
      ip: "2",
      exp: "7"
    };
    const res = await axios.post(
      `${baseUrlFree}:${port}/api/ssh/create`,
      body,
      { timeout: 10000 }
    );

    const raw = res?.data?.data;
    if (!raw) throw new Error("API kosong");

    const message = raw.replace(/\\n/g, "\n");

    await bot.sendMessage(chatId, message, {
      parse_mode: "HTML",
      disable_web_page_preview: true
    });

    // simpan limit HANYA jika API sukses
    setJeda(userId, "ssh", now)

    await bot.sendMessage(
      process.env.OWNER,
      `@${username} ${userId} get SSH (API)`
    );

    return; // ✅ API sukses → STOP
  } catch (err) {
    console.log("API mati / error, fallback ke lokal" + err);
  }

  // ======================
  // 3️⃣ FALLBACK LOCAL (HANYA JIKA API MATI)
  // ======================
  try {
    const Akun = await getAkunRandom("ssh");
    if (!Akun || !Akun.detail) throw new Error("Akun kosong");

    await bot.sendMessage(chatId, Akun.detail, {
      parse_mode: "HTML"
    });

    await bot.sendMessage(
      process.env.OWNER,
      `@${username} ${userId} get SSH (LOCAL)`
    );
  } catch (err) {
    await bot.sendMessage(chatId, "❌ Gagal mendapatkan akun SSH");
    console.log(err);
  }
} else if (query.data == "getV2RAY") {
  // hapus pesan lama
  try {
    if (lastMesageid[userId]) {
      await bot.deleteMessage(chatId, lastMesageid[userId]);
    }
  } catch {}

  const now = Date.now();
  if (!apiLimit[userId]) {
  apiLimit[userId] = {};
  }

  const last = apiLimit[userId].v2ray || 0;
  const canUseAPI = (now - last) >= API_COOLDOWN;
  console.log(last)

  // ======================
  // 1️⃣ JIKA KENA LIMIT → STOP (API MASIH HIDUP)
  // ======================
  if (!canUseAPI) {
    const sisa = API_COOLDOWN - (now - last);
    const jam = Math.ceil(sisa / (1000 * 60 * 60));

    await bot.sendMessage(
      chatId,
      `⏳ Anda telah mencapai limit hari ini.\nSilakan tunggu ± ${jam} jam`
    );
    return; // ⛔ STOP DI SINI
  }

  // ======================
  // 2️⃣ COBA API
  // ======================
  try {
    const body = {
      user: `free-vm-${userId}`,
      kouta: "10",
      ip: "2",
      exp: "7"
    };
    const res = await axios.post(
      `${baseUrlFree}:${port}/api/vmess/create`,
      body,
      { timeout: 10000 }
    );

    const raw = res?.data?.data;
    if (!raw) throw new Error("API kosong");

    const message = raw.replace(/\\n/g, "\n");

    await bot.sendMessage(chatId, message, {
      parse_mode: "HTML",
      disable_web_page_preview: true
    });

    // simpan limit HANYA jika API sukses
    setJeda(userId, "v2ray", now)

    await bot.sendMessage(
      process.env.OWNER,
      `@${username} ${userId} get v2ray (API)`
    );

    return; // ✅ API sukses → STOP
  } catch (err) {
    console.log("API mati / error, fallback ke lokal" + err);
  }

  // ======================
  // 3️⃣ FALLBACK LOCAL (HANYA JIKA API MATI)
  // ======================
  try {
    const Akun = await getAkunRandom("ssh");
    if (!Akun || !Akun.detail) throw new Error("Akun kosong");

    await bot.sendMessage(chatId, Akun.detail, {
      parse_mode: "HTML"
    });

    await bot.sendMessage(
      process.env.OWNER,
      `@${username} ${userId} get SSH (LOCAL)`
    );
  } catch (err) {
    await bot.sendMessage(chatId, "❌ Gagal mendapatkan akun SSH");
    console.log(err);
  }
} else if (query.data == "ssh") {
			const exp = await getDate(userstep[userId].data.exp);
			try {
				await createAcount(userstep[userId].data.data, "ssh", exp);
				bot.editMessageText("Berhasil Menambahkan akun", {
					chat_id: chatId,
					message_id: messageId
				});
				clearUserStep(userId);
			} catch (err) {
				bot.editMessageText("terjadi kesalahan server", {
					chat_id: chatId,
					message_id: messageId
				});
				console.error("Error:", err);
				clearUserStep(userId);
			}
		} else if (query.data == "v2ray") {
			const exp = await getDate(userstep[userId].data.exp);
			console.log("exppppppppp ", exp);
			console.log(userstep[userId].data.exp);
			try {
				await createAcount(userstep[userId].data.data, "v2ray", exp);
				bot.editMessageText("Berhasil Menambahkan akun", {
					chat_id: chatId,
					message_id: messageId
				});
				clearUserStep(userId);
			} catch (err) {
				console.error("Error:", err);
				bot.editMessageText("terjadi kesalahan server", {
					chat_id: chatId,
					message_id: messageId
				});
				clearUserStep(userId);
			}
		}
	});
};