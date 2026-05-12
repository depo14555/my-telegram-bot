require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const driveUploader = require('./driveUploader');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const DRIVE_FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID || null;

if (!TOKEN) {
  console.error('TELEGRAM_BOT_TOKEN is not set');
  process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });

// Determine file info from a Telegram message
function getFileInfo(msg) {
  if (msg.document) {
    return {
      fileId: msg.document.file_id,
      fileName: msg.document.file_name || `file_${Date.now()}`,
      mimeType: msg.document.mime_type || 'application/octet-stream',
    };
  }

  if (msg.photo) {
    const photo = msg.photo[msg.photo.length - 1]; // largest size
    return {
      fileId: photo.file_id,
      fileName: `photo_${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
    };
  }

  if (msg.video) {
    return {
      fileId: msg.video.file_id,
      fileName: msg.video.file_name || `video_${Date.now()}.mp4`,
      mimeType: msg.video.mime_type || 'video/mp4',
    };
  }

  if (msg.audio) {
    return {
      fileId: msg.audio.file_id,
      fileName: msg.audio.file_name || `audio_${Date.now()}.mp3`,
      mimeType: msg.audio.mime_type || 'audio/mpeg',
    };
  }

  if (msg.voice) {
    return {
      fileId: msg.voice.file_id,
      fileName: `voice_${Date.now()}.ogg`,
      mimeType: 'audio/ogg',
    };
  }

  if (msg.video_note) {
    return {
      fileId: msg.video_note.file_id,
      fileName: `videonote_${Date.now()}.mp4`,
      mimeType: 'video/mp4',
    };
  }

  if (msg.sticker) {
    const ext = msg.sticker.is_animated ? 'tgs' : msg.sticker.is_video ? 'webm' : 'webp';
    return {
      fileId: msg.sticker.file_id,
      fileName: `sticker_${Date.now()}.${ext}`,
      mimeType: `image/${ext}`,
    };
  }

  return null;
}

bot.onText(/\/start/, (msg) => {
  const name = msg.from.first_name || 'друже';
  bot.sendMessage(
    msg.chat.id,
    `Привіт, ${name}! 👋\n\nНадішли мені будь-який файл, фото, відео або аудіо — і я збережу його на Google Drive.\n\nКоманди:\n/start — це повідомлення\n/help — довідка`
  );
});

bot.onText(/\/help/, (msg) => {
  bot.sendMessage(
    msg.chat.id,
    'Просто надішли файл у цей чат.\n\nПідтримувані типи:\n• Документи\n• Фото\n• Відео\n• Аудіо / голосові повідомлення\n• Відео-нотатки\n• Стікери\n\nФайл буде завантажено на Google Drive і ти отримаєш посилання.'
  );
});

// Handle all message types that may contain files
bot.on('message', async (msg) => {
  // Skip text-only messages (commands handled above)
  const fileInfo = getFileInfo(msg);
  if (!fileInfo) return;

  const chatId = msg.chat.id;
  const statusMsg = await bot.sendMessage(chatId, '⏳ Завантажую файл на Google Drive...');

  try {
    const telegramFile = await bot.getFile(fileInfo.fileId);
    const fileUrl = `https://api.telegram.org/file/bot${TOKEN}/${telegramFile.file_path}`;

    const driveFile = await driveUploader.upload({
      fileName: fileInfo.fileName,
      mimeType: fileInfo.mimeType,
      fileUrl,
      folderId: DRIVE_FOLDER_ID,
    });

    await bot.editMessageText(
      `✅ Файл збережено на Google Drive!\n\n📄 Назва: ${driveFile.name}\n🔗 Посилання: ${driveFile.webViewLink}`,
      { chat_id: chatId, message_id: statusMsg.message_id }
    );
  } catch (err) {
    console.error('Upload error:', err.message);
    await bot.editMessageText(
      `❌ Помилка під час завантаження: ${err.message}`,
      { chat_id: chatId, message_id: statusMsg.message_id }
    );
  }
});

bot.on('polling_error', (err) => {
  console.error('Polling error:', err.message);
});

console.log('Bot started...');
