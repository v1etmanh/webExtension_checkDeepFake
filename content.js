// Khởi tạo listener để giao tiếp với popup
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    // Kiểm tra video trên trang
    if (request.action === "checkVideos") {
      const videos = document.querySelectorAll('video');
      sendResponse({videoCount: videos.length});
      return true;
    }
    
    // Trích xuất frame
    if (request.action === "extractFrames") {
      const videos = document.querySelectorAll('video');
      if (videos.length > 0) {
        extractFrames(videos[0], {
          frameCount: request.frameCount,
          quality: request.quality
        });
      }
      return true;
    }
  });
  
  // Function trích xuất frame
  async function extractFrames(videoElement, options = {}) {
    // Thiết lập các tham số
    const frameCount = options.frameCount || 10;
    const quality = options.quality || 0.8;
    
    // Tạo canvas để chụp frame
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    
    // Mảng lưu trữ frame
    const frames = [];
    
    // Lưu trạng thái ban đầu của video
    const initialTime = videoElement.currentTime;
    const initialPaused = videoElement.paused;
    if (!initialPaused) videoElement.pause();
    
    // Tính khoảng cách thời gian giữa các frame
    const duration = videoElement.duration;
    const interval = duration / frameCount;
    
    // Trích xuất từng frame
    for (let i = 0; i < frameCount; i++) {
      const timePoint = i * interval;
      
      // Cập nhật tiến trình
      const progressPercentage = Math.round((i / frameCount) * 100);
      chrome.runtime.sendMessage({
        action: "updateProgress",
        progress: progressPercentage
      });
      
      // Thiết lập thời điểm video
      videoElement.currentTime = timePoint;
      
      // Đợi video seek đến vị trí cần thiết
      await new Promise(resolve => {
        const seekHandler = () => {
          videoElement.removeEventListener('seeked', seekHandler);
          resolve();
        };
        videoElement.addEventListener('seeked', seekHandler);
      });
      
      // Chụp frame
      ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
      
      // Lưu frame vào mảng
      frames.push({
        image: canvas.toDataURL('image/jpeg', quality),
        time: timePoint
      });
    }
    
    // Khôi phục trạng thái video
    videoElement.currentTime = initialTime;
    if (!initialPaused) videoElement.play();
    
    // Gửi kết quả về popup
    chrome.runtime.sendMessage({
      action: "showResults",
      frames: frames
    });
  }