// Escapes every RegExp metacharacter so user search text is matched literally.
// Prevents regex injection and ReDoS patterns such as "(a+)+$".
module.exports = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
