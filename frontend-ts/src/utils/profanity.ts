import filter from 'leo-profanity';

// leo-profanity по умолчанию содержит только английский словарь.
// Добавляем русский, чтобы фильтр работал и для русскоязычных сообщений.
filter.add(filter.getDictionary('ru'));

export default filter;
