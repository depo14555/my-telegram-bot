const { google } = require('googleapis');
const { Readable } = require('stream');
const axios = require('axios');

class DriveUploader {
  constructor() {
    this.drive = null;
    this._init();
  }

  _init() {
    // Authenticate via service account JSON stored in env var
    const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);

    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/drive.file'],
    });

    this.drive = google.drive({ version: 'v3', auth });
  }

  // Download a file from a URL and return it as a readable stream
  async _downloadStream(url) {
    const response = await axios.get(url, { responseType: 'stream' });
    return response.data;
  }

  // Upload a file to Google Drive, returns the file metadata
  async upload({ fileName, mimeType, fileUrl, folderId }) {
    const fileStream = await this._downloadStream(fileUrl);

    const requestBody = {
      name: fileName,
      mimeType,
    };

    if (folderId) {
      requestBody.parents = [folderId];
    }

    const media = {
      mimeType,
      body: fileStream,
    };

    const response = await this.drive.files.create({
      requestBody,
      media,
      fields: 'id, name, webViewLink, webContentLink',
    });

    // Make the file readable by anyone with the link
    await this.drive.permissions.create({
      fileId: response.data.id,
      requestBody: {
        role: 'reader',
        type: 'anyone',
      },
    });

    return response.data;
  }
}

module.exports = new DriveUploader();
