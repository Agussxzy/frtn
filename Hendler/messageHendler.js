const broadcash = require("../module/bc.js");
const axios = require("axios");
const Server = require("../model/Server.js");
const User = require("../model/User.js");
const {
	setUserStep,
	getUserStep,
	clearUserStep,
	getlastMesage_id,
	setlastMesage_id
} = require("../module/Session.js");
const { isNumber } = require("../module/validasi.js");

module.exports = bot => {
	bot.on("message", async msg => {
		const chatId = msg.chat.id;
		const userId = msg.from.id;
		const UserStep = getUserStep();
		const input = msg.text?.trim();
		const lastMesageid = getlastMesage_id();
		
		broadcash.handleMessage(bot, msg);

		if (!UserStep[userId] || input.startsWith("/")) return;
		if (UserStep[userId].step == "inputBc") {
			const message = msg.text?.trim();
			broadcash(bot, chatId, message);
			clearUserStep(userId);
		} else if (UserStep[userId].step == "inptAcount") {
			const message = msg.text?.trim();
			setUserStep(userId, { step: "inptexp", data: { message } });
			bot.deleteMessage(chatId, lastMesageid[userId]);
			bot.sendMessage(chatId, "Masukan day exp akun contoh 30 = 30 day");
		} else if (UserStep[userId].step == "inptexp") {
			const exp = msg.text?.trim();
			if (!isNumber(exp)) {
				bot.sendMessage(chatId, "mohon masukan angka!");
				return;
			}
			const data = UserStep[userId].data.message;
			console.log(data);
			bot.sendMessage(chatId, "Masukan type akun", {
				reply_markup: {
					inline_keyboard: [
						[
							{
								text: "SSH",
								callback_data: "ssh"
							},
							{
								text: "V2RAY",
								callback_data: "v2ray"
							}
						]
					]
				}
			});
			setUserStep(userId, { data: { exp, data } });
		} else if (UserStep[userId].step == "premAccUser") {
			const username = msg.text?.trim();
			if (!username) return bot.sendMessage(chatId, "Username tidak boleh kosong!");
			const { serverId, type, exp } = UserStep[userId].data;
			if (type === "ssh") {
				setUserStep(userId, { step: "premAccPass", data: { serverId, type, exp, user: username } });
				bot.sendMessage(chatId, "Masukkan password:");
			} else {
				doCreatePremiumAccount(bot, chatId, { serverId, type, exp, user: username, userId });
				clearUserStep(userId);
			}
		} else if (UserStep[userId].step == "premAccPass") {
			const password = msg.text?.trim();
			if (!password) return bot.sendMessage(chatId, "Password tidak boleh kosong!");
			const data = UserStep[userId].data;
			doCreatePremiumAccount(bot, chatId, { ...data, password, userId });
			clearUserStep(userId);
		}
	});
};

async function doCreatePremiumAccount(bot, chatId, opts) {
	try {
		const server = await Server.findByPk(opts.serverId);
		if (!server) return bot.sendMessage(chatId, "Server tidak ditemukan");

		const prices = server.prices ? JSON.parse(server.prices) : {};
		const price = Number(prices[opts.exp]) || 0;

		let body, endpoint;
		if (opts.type === "ssh") {
			body = { user: opts.user, password: opts.password, ip: "2", exp: opts.exp };
			endpoint = "/api/ssh/create";
		} else {
			body = { user: opts.user, kouta: "900", ip: "2", exp: opts.exp };
			if (opts.type === "vmess") endpoint = "/api/vmess/create";
			else if (opts.type === "vless") endpoint = "/api/vless/create";
			else endpoint = "/api/tro/create";
		}

		const res = await axios.post(`${server.baseUrl}:${server.port}${endpoint}`, body);
		const raw = res?.data?.data;
		if (!raw) throw new Error("API kosong");
		const message = raw.replace(/\\n/g, "\n");
		await bot.sendMessage(chatId, message, { parse_mode: "HTML", disable_web_page_preview: true });

		if (price > 0) {
			const u = await User.findByPk(opts.userId);
			if (u) {
				u.balance -= price;
				await u.save();
			}
		}
	} catch (err) {
		console.log(err);
		bot.sendMessage(chatId, "Terjadi kesalahan server. Silakan hubungi admin");
	}
}