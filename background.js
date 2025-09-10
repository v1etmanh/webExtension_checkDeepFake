// Lắng nghe khi extension được cài đặt hoặc cập nhật
chrome.runtime.onInstalled.addListener(function() {
    console.log('Video Frame Extractor đã được cài đặt.');
  });
  
  // Xử lý message từ content script hoặc popup
  chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    // Có thể thêm xử lý nếu cần
    return true;
  });