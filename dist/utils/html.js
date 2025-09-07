export function escapeHtml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
export function formatContact(contact) {
    // Нормализация телефона
    let phone = contact.replace(/\D/g, '');
    if (phone.startsWith('8')) {
        phone = '7' + phone.slice(1);
    }
    if (phone.startsWith('7') && phone.length === 11) {
        return `+${phone}`;
    }
    return contact;
}
//# sourceMappingURL=html.js.map