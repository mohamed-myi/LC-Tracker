// Popup script - handles UI logic and communication with background scripts

document.addEventListener('DOMContentLoaded', init);

// State
let questionData = null;
let settings = {
    spreadsheetId: '',
    sheetName: ''
};

// DOM Elements
const elements = {
    mainContent: document.getElementById('mainContent'),
    settingsPanel: document.getElementById('settingsPanel'),
    notLeetCode: document.getElementById('notLeetCode'),
    questionNumber: document.getElementById('questionNumber'),
    questionTitle: document.getElementById('questionTitle'),
    trackerForm: document.getElementById('trackerForm'),
    topicInput: document.getElementById('topic'),
    notesInput: document.getElementById('notes'),
    saveBtn: document.getElementById('saveBtn'),
    btnText: document.querySelector('.btn-text'),
    btnLoader: document.querySelector('.btn-loader'),
    statusMessage: document.getElementById('statusMessage'),
    settingsBtn: document.getElementById('settingsBtn'),
    backBtn: document.getElementById('backBtn'),
    spreadsheetIdInput: document.getElementById('spreadsheetId'),
    sheetNameInput: document.getElementById('sheetName'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn'),
    testAuthBtn: document.getElementById('testAuthBtn')
};

async function init() {
    await loadSettings();

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab?.url?.includes('leetcode.com/problems/')) {
        showNotLeetCode();
        return;
    }

    try {
        questionData = await getQuestionDataFromTab(tab.id);
        displayQuestionData(questionData);
    } catch (error) {
        console.error('Failed to get question data:', error);
        showNotLeetCode();
    }

    setupEventListeners();
}

async function loadSettings() {
    return new Promise((resolve) => {
        chrome.storage.sync.get(['spreadsheetId', 'sheetName'], (result) => {
            settings.spreadsheetId = result.spreadsheetId || '';
            settings.sheetName = result.sheetName || '';
            elements.spreadsheetIdInput.value = settings.spreadsheetId;
            elements.sheetNameInput.value = settings.sheetName;
            resolve();
        });
    });
}

async function saveSettings() {
    settings.spreadsheetId = elements.spreadsheetIdInput.value.trim();
    settings.sheetName = elements.sheetNameInput.value.trim();

    return new Promise((resolve) => {
        chrome.storage.sync.set({
            spreadsheetId: settings.spreadsheetId,
            sheetName: settings.sheetName
        }, resolve);
    });
}

async function getQuestionDataFromTab(tabId) {
    return new Promise((resolve, reject) => {
        chrome.tabs.sendMessage(tabId, { action: 'getQuestionData' }, (response) => {
            if (chrome.runtime.lastError) {
                chrome.scripting.executeScript({
                    target: { tabId },
                    files: ['content.js']
                }).then(() => {
                    setTimeout(() => {
                        chrome.tabs.sendMessage(tabId, { action: 'getQuestionData' }, (response) => {
                            if (chrome.runtime.lastError || !response) {
                                reject(new Error('Failed to get question data'));
                            } else {
                                resolve(response);
                            }
                        });
                    }, 100);
                }).catch(reject);
            } else if (response) {
                resolve(response);
            } else {
                reject(new Error('No response from content script'));
            }
        });
    });
}

function displayQuestionData(data) {
    elements.questionNumber.textContent = `#${data.questionNumber}`;
    elements.questionTitle.textContent = data.title || 'Unknown Question';
    elements.mainContent.classList.remove('hidden');
}

function showNotLeetCode() {
    elements.mainContent.classList.add('hidden');
    elements.settingsPanel.classList.add('hidden');
    elements.notLeetCode.classList.remove('hidden');
}

function setupEventListeners() {
    elements.trackerForm.addEventListener('submit', handleSubmit);

    elements.settingsBtn.addEventListener('click', () => {
        elements.mainContent.classList.add('hidden');
        elements.settingsPanel.classList.remove('hidden');
    });

    elements.backBtn.addEventListener('click', () => {
        elements.settingsPanel.classList.add('hidden');
        elements.mainContent.classList.remove('hidden');
    });

    elements.saveSettingsBtn.addEventListener('click', async () => {
        await saveSettings();
        showStatus('Settings saved!', 'success');
        setTimeout(() => {
            elements.settingsPanel.classList.add('hidden');
            elements.mainContent.classList.remove('hidden');
            hideStatus();
        }, 1000);
    });

    elements.testAuthBtn.addEventListener('click', testAuthentication);
}

async function handleSubmit(e) {
    e.preventDefault();

    const topic = elements.topicInput.value.trim();
    const notes = elements.notesInput.value.trim();

    setLoading(true);
    hideStatus();

    try {
        const response = await chrome.runtime.sendMessage({
            action: 'saveToSheet',
            spreadsheetId: settings.spreadsheetId,
            sheetName: settings.sheetName,
            questionData: questionData,
            topic: topic,
            notes: notes
        });

        if (response.success) {
            showStatus('Saved to Google Sheet!', 'success');
            elements.topicInput.value = '';
            elements.notesInput.value = '';
        } else {
            throw new Error(response.error || 'Failed to save');
        }
    } catch (error) {
        console.error('Save error:', error);
        showStatus(`Error: ${error.message}`, 'error');
    } finally {
        setLoading(false);
    }
}

async function testAuthentication() {
    elements.testAuthBtn.disabled = true;
    elements.testAuthBtn.textContent = 'Testing...';

    try {
        const response = await chrome.runtime.sendMessage({ action: 'testAuth' });

        if (response.success) {
            showStatus('✓ Authentication successful!', 'success');
        } else {
            throw new Error(response.error || 'Authentication failed');
        }
    } catch (error) {
        showStatus(`Auth error: ${error.message}`, 'error');
    } finally {
        elements.testAuthBtn.disabled = false;
        elements.testAuthBtn.textContent = 'Test Connection';
    }
}

function setLoading(loading) {
    elements.saveBtn.disabled = loading;
    elements.btnText.classList.toggle('hidden', loading);
    elements.btnLoader.classList.toggle('hidden', !loading);
}

function showStatus(message, type) {
    elements.statusMessage.textContent = message;
    elements.statusMessage.className = `status-message ${type}`;
    elements.statusMessage.classList.remove('hidden');
}

function hideStatus() {
    elements.statusMessage.classList.add('hidden');
}
