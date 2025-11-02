// api.js - Xử lý gọi API Deepfake Detection

const DEEPFAKE_API = {
  baseUrl: 'https://www.detectdeepfakes.com/api/v1',
  
  // Lấy API key từ storage
  async getApiKey() {
    const result = await chrome.storage.local.get(['apiKey']);
    return result.apiKey;
  },
  
  // Lưu API key
  async saveApiKey(apiKey) {
    await chrome.storage.local.set({ apiKey });
  },
  
  // Kiểm tra API key có hợp lệ không
  async validateApiKey(apiKey) {
    try {
      const response = await fetch(`${this.baseUrl}/me.json`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        return { success: true, data };
      } else {
        return { success: false, error: `HTTP ${response.status}` };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
  
  // Convert base64 image to blob
  base64ToBlob(base64Data) {
    const parts = base64Data.split(';base64,');
    const contentType = parts[0].split(':')[1];
    const raw = window.atob(parts[1]);
    const rawLength = raw.length;
    const uInt8Array = new Uint8Array(rawLength);
    
    for (let i = 0; i < rawLength; ++i) {
      uInt8Array[i] = raw.charCodeAt(i);
    }
    
    return new Blob([uInt8Array], { type: contentType });
  },
  
  // Gửi ảnh để kiểm tra deepfake
  async checkDeepfake(imageBase64, apiKey) {
    try {
      const blob = this.base64ToBlob(imageBase64);
      const formData = new FormData();
      formData.append('image', blob, 'frame.jpg');
      
      const response = await fetch(`${this.baseUrl}/detect`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`
        },
        body: formData
      });
      
      if (response.ok) {
        const data = await response.json();
        return { success: true, data };
      } else {
        const error = await response.text();
        return { success: false, error: `HTTP ${response.status}: ${error}` };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
  
  // Kiểm tra nhiều ảnh cùng lúc
  async checkMultipleFrames(frames, apiKey, progressCallback) {
    const results = [];
    
    for (let i = 0; i < frames.length; i++) {
      // Cập nhật tiến trình
      if (progressCallback) {
        progressCallback(i + 1, frames.length);
      }
      
      const result = await this.checkDeepfake(frames[i].image, apiKey);
      results.push({
        frameIndex: i,
        time: frames[i].time,
        ...result
      });
      
      // Đợi một chút để tránh rate limit
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    return results;
  }
};

// Export để sử dụng ở các file khác
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DEEPFAKE_API;
}