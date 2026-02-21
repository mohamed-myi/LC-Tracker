async function getAuthToken() {
    return new Promise((resolve, reject) => {
        chrome.identity.getAuthToken({ interactive: true }, (token) => {
            if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
            } else {
                resolve(token);
            }
        });
    });
}

async function appendToSheet(spreadsheetId, sheetName, values) {
    const token = await getAuthToken();

    const range = sheetName ? `${sheetName}!A:D` : 'Sheet1!A:D';
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            values: [values]
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Failed to write to sheet');
    }

    return await response.json();
}

const SPREADSHEET_ID = '__SPREADSHEET_ID__';

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'saveToSheet') {
        const { sheetName, questionData, topic, notes } = request;

        const linkFormula = `=HYPERLINK("${questionData.url}", "${questionData.questionNumber}")`;

        const rowData = [
            linkFormula,
            questionData.title,
            topic,
            notes
        ];

        appendToSheet(SPREADSHEET_ID, sheetName, rowData)
            .then(result => {
                sendResponse({ success: true, result });
            })
            .catch(error => {
                sendResponse({ success: false, error: error.message });
            });

        return true;
    }

    if (request.action === 'testAuth') {
        getAuthToken()
            .then(token => {
                sendResponse({ success: true, hasToken: !!token });
            })
            .catch(error => {
                sendResponse({ success: false, error: error.message });
            });

        return true;
    }
});
