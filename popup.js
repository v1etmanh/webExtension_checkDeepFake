document.addEventListener('DOMContentLoaded', function() {
    // Kiểm tra xem có video nào trên trang không
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      chrome.tabs.sendMessage(tabs[0].id, {action: "checkVideos"}, function(response) {
        if (response && response.videoCount > 0) {
          document.getElementById('status').textContent = 
            `Tìm thấy ${response.videoCount} video trên trang`;
          document.getElementById('settings-panel').style.display = 'block';
        } else {
          document.getElementById('status').textContent = 
            'Không tìm thấy video nào trên trang này';
        }
      });
    });
    
    // Xử lý nút trích xuất
    document.getElementById('extract-btn').addEventListener('click', function() {
      const frameCount = document.getElementById('frameCount').value;
      const quality = document.getElementById('quality').value;
      
      // Hiển thị thanh tiến trình
      document.getElementById('progress-container').style.display = 'block';
      document.getElementById('progress-bar').value = 0;
      
      // Gửi yêu cầu trích xuất đến content script
      chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        chrome.tabs.sendMessage(
          tabs[0].id, 
          {
            action: "extractFrames",
            frameCount: parseInt(frameCount),
            quality: parseFloat(quality)
          }
        );
      });
    });
    
    // Lắng nghe tiến trình từ content script
    chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
      if (request.action === "updateProgress") {
        document.getElementById('progress-bar').value = request.progress;
      }
      
      if (request.action === "showResults") {
        document.getElementById('progress-container').style.display = 'none';
        document.getElementById('result-panel').style.display = 'block';
        
        // Hiển thị các frame
        displayFrames(request.frames);
      }
    });
    
    // Hiển thị frame trong popup
    function displayFrames(frames) {
      const container = document.getElementById('frames-container');
      container.innerHTML = '';
      
      frames.forEach((frame, index) => {
        const frameElement = document.createElement('div');
        frameElement.style.margin = '10px 0';
        frameElement.style.position = 'relative';
        
        const img = document.createElement('img');
        img.src = frame.image;
        img.style.maxWidth = '100%';
        img.style.border = '1px solid #ddd';
        
        const timeLabel = document.createElement('div');
        timeLabel.textContent = `${frame.time.toFixed(2)}s`;
        timeLabel.style.position = 'absolute';
        timeLabel.style.bottom = '5px';
        timeLabel.style.left = '5px';
        timeLabel.style.backgroundColor = 'rgba(0,0,0,0.7)';
        timeLabel.style.color = 'white';
        timeLabel.style.padding = '3px 6px';
        timeLabel.style.borderRadius = '3px';
        
        const downloadBtn = document.createElement('button');
        downloadBtn.textContent = 'Tải xuống';
        downloadBtn.style.position = 'absolute';
        downloadBtn.style.top = '5px';
        downloadBtn.style.right = '5px';
        
        downloadBtn.addEventListener('click', function() {
          const link = document.createElement('a');
          link.href = frame.image;
          link.download = `frame_${index}_${frame.time.toFixed(2)}s.jpg`;
          link.click();
        });
        
        frameElement.appendChild(img);
        frameElement.appendChild(timeLabel);
        frameElement.appendChild(downloadBtn);
        container.appendChild(frameElement);
      });
    }
  });