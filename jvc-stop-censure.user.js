// ==UserScript==
// @name         JVC Stop Censure
// @version      1.0.0
// @description  Permet de chiffrer des messages dans les stickers
// @author       m7r-227
// @match        https://*.jeuxvideo.com/forums/*
// @run-at       document-idle
// @downloadURL  https://github.com/m7r-227/jvc-stop-censure/raw/refs/heads/main/jvc-stop-censure.user.js
// @updateURL    https://github.com/m7r-227/jvc-stop-censure/raw/refs/heads/main/jvc-stop-censure.user.js
// ==/UserScript==

const info = JSON.parse(atob(unsafeWindow.jvc.forumsAppPayload));
const isForum = !info.hasOwnProperty('topicId');
const isTopic = info.hasOwnProperty('topicId');

if (isForum) {
    initForum();
} else if (isTopic) {
    initTopic();
}

function initForum() {
    initTextarea();
}

function initTopic() {
    initHiddenMessages();
    initTextarea();
}

function initHiddenMessages() {
    const messages = document.querySelectorAll('#listMessages .messageUser');
    for (const message of messages) {
        const messageId = parseInt(message.id.split('-').pop());
        const messageInfo = info.listMessage.find((m) => m.id === messageId);
        const urls = getMessageUrls(messageInfo.text);
        for (let i = urls.length - 1; i >= 0; i--) {
            const url = urls[i];
            if (url.includes('#jvc_')) {
                const encrypted = url.split('#jvc_').pop();
                const decypted = atob(encrypted);
                const html = addStickers(decypted);
                displaySecretMessage(message, html);
            }
        }
    }
}

function initTextarea() {
    let textarea;
    if (isForum) {
        textarea = document.querySelector('#message_topic');
    }
    if (isTopic) {
        textarea = document.querySelector('#message_reponse');
    }

    const secretMessageTextarea = document.createElement('textarea');
    secretMessageTextarea.style.paddingBottom = '15px';
    secretMessageTextarea.classList.add('messageEditor__containerPreview', 'w-100');
    secretMessageTextarea.placeholder = 'Message secret';
    secretMessageTextarea.addEventListener('keyup', () => {
        const secretMessage = secretMessageTextarea.value.trim();
        let jvcMessage = textarea.value;
        const urls = getMessageUrls(jvcMessage);

        if (urls.length === 0) {
            const defaultSticker = 'https://image.noelshack.com/fichiers/2018/26/7/1530476579-reupjesus.png'
            jvcMessage += '\n' + defaultSticker;
            urls.push(defaultSticker);
        }

        // On enlève tous les messages chiffrés précédents pour éviter les conflits
        {
            let newMessage = jvcMessage;
            for (const url of urls) {
                if (url.includes('#jvc_')) {
                    const cleanUrl = url.split('#jvc_')[0];
                    newMessage = newMessage.replace(url, cleanUrl);
                }
            }
            if (newMessage !== jvcMessage) {
                setMessageEditorValue(textarea, newMessage);
            }
        }

        const url = urls[0];
        let newUrl = url.split('#')[0] + '#jvc_' + btoa(secretMessage);
        const newMessage = jvcMessage.replace(url, newUrl);
        setMessageEditorValue(textarea, newMessage);
    });

    const messageEditorContainer = document.querySelector('.messageEditor__containerEdit');
    messageEditorContainer.insertAdjacentElement('afterend', secretMessageTextarea);
}

function setMessageEditorValue(textarea, message) {
    const prototype = Object.getPrototypeOf(textarea);
    const nativeSetter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
    nativeSetter.call(textarea, message);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
}

function getMessageUrls(text) {
    return text.match(/https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&\/=]*)/g) || [];
}

function displaySecretMessage(postContainer, text) {
    const html = `
        <div class="messageUser">
            <div class="messageUser__card" style="background: #498438; border-top: 0; border-top-right-radius: 0; border-top-left-radius: 0;">
                <div class="messageUser__main">
                    <div class="messageUser__msg">
                        <p class="message__noBlankline">${text}</p>
                    </div>
                </div>
            </div>
        </div>
    `;

    const card = postContainer.querySelector('.messageUser__card');
    card.style.borderBottomRightRadius = '0';
    card.style.borderBottomLeftRadius = '0';
    card.style.marginBottom = '0';

    postContainer.insertAdjacentHTML('afterend', html);
}

function addStickers(text) {
    const links = [
        /^https?:\/\/(?:.*?\.)noelshack.com/,
        /^https:\/\/risibank.fr\/cache\/medias/
    ];

    const urls = getMessageUrls(text);

    for (const url of urls) {
        for (const regex of links) {
            if (regex.test(url)) {
                const html = `
                    <a href="${url}" target="_blank" class="xXx risibank-image-enhancer-link" style="position: relative;">
                        <img class="message__urlImg message__urlImgSticker" src="${url}" loading="lazy"  sizes="90px">
                    </a>
                `
                text = text.replace(url, html);
            }
        }
    }

    return text;
}
