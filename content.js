// Content script that runs on LeetCode problem pages
// Extracts question data and responds to popup requests

function extractQuestionData() {
  const url = window.location.href;
  
  const urlMatch = url.match(/leetcode\.com\/problems\/([^\/]+)/);
  const slug = urlMatch ? urlMatch[1] : '';
  
  let title = '';
  let questionNumber = '';
  
  const titleSelectors = [
    '[data-cy="question-title"]',
    '.text-title-large a',
    'div[class*="text-title-large"]',
    'a[class*="text-label-r"]',
    '.mr-2.text-lg.font-medium',
    'div[class*="flexlayout__tab"] span[class*="text-"]'
  ];
  
  for (const selector of titleSelectors) {
    const element = document.querySelector(selector);
    if (element && element.textContent.trim()) {
      const fullTitle = element.textContent.trim();
      const match = fullTitle.match(/^(\d+)\.\s*(.+)$/);
      if (match) {
        questionNumber = match[1];
        title = match[2];
      } else {
        title = fullTitle;
      }
      break;
    }
  }
  
  if (!questionNumber) {
    const numberElement = document.querySelector('[class*="question-row"] span');
    if (numberElement) {
      const numMatch = numberElement.textContent.match(/\d+/);
      if (numMatch) questionNumber = numMatch[0];
    }
  }
  
  if (!title && slug) {
    title = slug.split('-').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  }
  
  return {
    url: url.split('?')[0],
    title: title,
    questionNumber: questionNumber || 'N/A',
    slug: slug
  };
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getQuestionData') {
    const data = extractQuestionData();
    sendResponse(data);
  }
  return true;
});
