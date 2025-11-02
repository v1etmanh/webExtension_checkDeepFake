document.addEventListener('DOMContentLoaded', function() {
    let extractedFrames = [];
    
    // Load API key đã lưu
    loadSavedApiKey();
    
    // Lưu API key
    document.getElementById('save-api-btn').addEventListener('click', async function() {
      const apiKey = document.getElementById('api-key').value.trim();
      if (!apiKey) {
        showApiStatus('Vui lòng nhập API key', 'error');
        return;
      }
      
      await DEEPFAKE_API.saveApiKey(apiKey);
      showApiStatus('API key đã được lưu', 'success');
      
      // Hiện nút kiểm tra deepfake
      document.getElementById('extract-and-check-btn').classList.remove('hidden');
    });
    
    // Test API key
    document.getElementById('test-api-btn').addEventListener('click', async function() {
      const apiKey = document.getElementById('api-key').value.trim();
      if (!apiKey) {
        showApiStatus('Vui lòng nhập API key', 'error');
        return;
      }
      
      showApiStatus('Đang kiểm tra API key...', 'info');
      const result = await DEEPFAKE_API.validateApiKey(apiKey);
      
      if (result.success) {
        showApiStatus('✅ API key hợp lệ!', 'success');
        document.getElementById('extract-and-check-btn').classList.remove('hidden');
      } else {
        showApiStatus(`❌ API key không hợp lệ: ${result.error}`, 'error');
      }
    });
    
    // Kiểm tra video trên trang
    chrome.tabs.query({active: true, currentWindow: true}, async function(tabs) {
      const tab = tabs[0];
      
      if (!tab.url || !tab.url.startsWith('http')) {
        document.getElementById('status').textContent = 
          'Extension không hoạt động trên trang này';
        return;
      }
      
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        });
      } catch (error) {
        console.log('Script injection:', error.message);
      }
      
      setTimeout(() => {
        chrome.tabs.sendMessage(tab.id, {action: "checkVideos"}, function(response) {
          if (chrome.runtime.lastError) {
            document.getElementById('status').textContent = 
              'Không thể kết nối. Vui lòng tải lại trang.';
            return;
          }
          
          if (response && response.videoCount > 0) {
            document.getElementById('status').textContent = 
              `Tìm thấy ${response.videoCount} video`;
            document.getElementById('settings-panel').classList.remove('hidden');
          } else {
            document.getElementById('status').textContent = 
              'Không tìm thấy video nào';
          }
        });
      }, 100);
    });
    
    // Trích xuất frame thường
    document.getElementById('extract-btn').addEventListener('click', function() {
      extractFrames(false);
    });
    
    // Trích xuất và kiểm tra deepfake
    document.getElementById('extract-and-check-btn').addEventListener('click', function() {
      extractFrames(true);
    });
    
    // Hàm trích xuất frame
    function extractFrames(checkDeepfake) {
      const frameCount = document.getElementById('frameCount').value;
      const quality = document.getElementById('quality').value;
      
      document.getElementById('progress-container').classList.remove('hidden');
      document.getElementById('progress-bar').value = 0;
      document.getElementById('progress-text').textContent = 'Đang trích xuất frame...';
      
      chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        chrome.tabs.sendMessage(
          tabs[0].id, 
          {
            action: "extractFrames",
            frameCount: parseInt(frameCount),
            quality: parseFloat(quality),
            checkDeepfake: checkDeepfake
          },
          function(response) {
            if (chrome.runtime.lastError) {
              showApiStatus('Lỗi khi trích xuất', 'error');
              document.getElementById('progress-container').classList.add('hidden');
            }
          }
        );
      });
    }
    
    // Lắng nghe message từ content script
    chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
      if (request.action === "updateProgress") {
        document.getElementById('progress-bar').value = request.progress;
      }
      
      if (request.action === "showResults") {
        extractedFrames = request.frames;
        
        if (request.checkDeepfake) {
          // Kiểm tra deepfake
          checkDeepfakeForFrames(request.frames);
        } else {
          // Hiển thị frame thông thường
          displayFrames(request.frames);
          document.getElementById('progress-container').classList.add('hidden');
        }
      }
      
      return true;
    });
    
    // Kiểm tra deepfake cho các frame
    async function checkDeepfakeForFrames(frames) {
      const apiKey = await DEEPFAKE_API.getApiKey();
      
      if (!apiKey) {
        showApiStatus('Vui lòng nhập API key trước', 'error');
        document.getElementById('progress-container').classList.add('hidden');
        return;
      }
      
      document.getElementById('progress-text').textContent = 'Đang kiểm tra deepfake...';
      document.getElementById('progress-bar').value = 0;
      
      const results = await DEEPFAKE_API.checkMultipleFrames(
        frames,
        apiKey,
        (current, total) => {
          const progress = Math.round((current / total) * 100);
          document.getElementById('progress-bar').value = progress;
          document.getElementById('progress-text').textContent = 
            `Đang kiểm tra frame ${current}/${total}...`;
        }
      );
      
      document.getElementById('progress-container').classList.add('hidden');
      displayFramesWithDetection(frames, results);
    }
    
    // Hiển thị frame với kết quả detection
    function displayFramesWithDetection(frames, results) {
      document.getElementById('result-panel').classList.remove('hidden');
      const container = document.getElementById('frames-container');
      container.innerHTML = '';
      
      frames.forEach((frame, index) => {
        const result = results[index];
        const frameElement = document.createElement('div');
        frameElement.className = 'frame-result';
        
        // Thêm class dựa trên kết quả
        if (result.success && result.data) {
          const isFake = result.data.is_fake || result.data.confidence > 0.5;
          frameElement.classList.add(isFake ? 'fake' : 'real');
          
          // Badge
          const badge = document.createElement('div');
          badge.className = `detection-badge badge-${isFake ? 'fake' : 'real'}`;
          badge.textContent = isFake ? '⚠️ FAKE' : '✅ REAL';
          frameElement.appendChild(badge);
        }
        
        // Image
        const img = document.createElement('img');
        img.src = frame.image;
        frameElement.appendChild(img);
        
        // Info
        const info = document.createElement('div');
        info.style.marginTop = '10px';
        info.innerHTML = `
          <strong>Time:</strong> ${frame.time.toFixed(2)}s<br>
          ${result.success ? 
            `<strong>Confidence:</strong> ${(result.data.confidence * 100).toFixed(2)}%` :
            `<strong>Error:</strong> ${result.error}`
          }
        `;
        frameElement.appendChild(info);
        
        // Download button
        const downloadBtn = document.createElement('button');
        downloadBtn.textContent = 'Tải xuống';
        downloadBtn.style.marginTop = '5px';
        downloadBtn.addEventListener('click', function() {
          const link = document.createElement('a');
          link.href = frame.image;
          link.download = `frame_${index}_${frame.time.toFixed(2)}s.jpg`;
          link.click();
        });
        frameElement.appendChild(downloadBtn);
        
        container.appendChild(frameElement);
      });
    }
    
    // Hiển thị frame thông thường (không có detection)
    function displayFrames(frames) {
      document.getElementById('result-panel').classList.remove('hidden');
      const container = document.getElementById('frames-container');
      container.innerHTML = '';
      
      frames.forEach((frame, index) => {
        const frameElement = document.createElement('div');
        frameElement.className = 'frame-result';
        
        const img = document.createElement('img');
        img.src = frame.image;
        frameElement.appendChild(img);
        
        const timeLabel = document.createElement('div');
        timeLabel.textContent = `Time: ${frame.time.toFixed(2)}s`;
        timeLabel.style.marginTop = '5px';
        frameElement.appendChild(timeLabel);
        
        const downloadBtn = document.createElement('button');
        downloadBtn.textContent = 'Tải xuống';
        downloadBtn.style.marginTop = '5px';
        downloadBtn.addEventListener('click', function() {
          const link = document.createElement('a');
          link.href = frame.image;
          link.download = `frame_${index}_${frame.time.toFixed(2)}s.jpg`;
          link.click();
        });
        frameElement.appendChild(downloadBtn);
        
        container.appendChild(frameElement);
      });
    }
    
    // Helper functions
    async function loadSavedApiKey() {
      const apiKey = await DEEPFAKE_API.getApiKey();
      if (apiKey) {
        document.getElementById('api-key').value = apiKey;
        document.getElementById('extract-and-check-btn').classList.remove('hidden');
      }
    }
    
    function showApiStatus(message, type) {
      const statusDiv = document.getElementById('api-status');
      statusDiv.textContent = message;
      statusDiv.className = `api-status status-${type}`;
      statusDiv.style.display = 'block';
    }
});