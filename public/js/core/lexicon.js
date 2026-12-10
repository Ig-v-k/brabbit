// Word lists used by the metrics. Data only: no logic, no dependencies.

const Lexicon = (() => {
    const ARTICLES = ["a", "an", "the"];
    const DETERMINERS = ["this", "that", "these", "those", "some", "any", "all", "every", "each", "no", "another", "such"];
    const PREPOSITIONS = ["in", "on", "at", "to", "from", "by", "with", "as", "of", "for", "into", "onto", "out", "up",
        "down", "off", "over", "under", "about", "through", "after", "before", "like", "without", "around", "against",
        "between", "behind", "inside", "outside", "upon", "till", "til", "than", "via", "outta"];
    const CONJUNCTIONS = ["and", "but", "or", "nor", "so", "yet", "if", "because", "cause", "cuz", "though", "although",
        "while", "when", "whether", "unless", "until", "since", "then"];
    const FIRST_PERSON = ["i", "me", "my", "mine", "myself", "i'm", "i'll", "i've", "i'd", "i'ma", "ima"];
    const SECOND_PERSON = ["you", "your", "yours", "yourself", "yourselves", "you're", "you'll", "you've", "you'd", "ya",
        "y'all", "yall"];
    const PRONOUNS = [...FIRST_PERSON, ...SECOND_PERSON, "he", "him", "his", "himself", "he's", "she", "her", "hers",
        "herself", "she's", "it", "its", "it's", "itself", "we", "us", "our", "ours", "we're", "we'll", "they", "them",
        "their", "theirs", "they're", "they'll", "em", "who", "whom", "whose", "what", "which", "somebody", "someone",
        "something", "nobody", "nothing", "everybody", "everything", "anybody", "anything"];
    const AUXILIARIES = ["be", "am", "is", "are", "was", "were", "been", "being", "have", "has", "had", "do", "does", "did",
        "will", "would", "shall", "should", "can", "could", "may", "might", "must", "ain't", "don't", "doesn't", "didn't",
        "won't", "wouldn't", "can't", "couldn't", "shouldn't", "isn't", "aren't", "wasn't", "weren't", "haven't",
        "hasn't", "gonna", "wanna", "gotta", "not"];
    const VERBS = ["say", "get", "make", "go", "know", "take", "come", "see", "think", "look", "want", "like", "give",
        "use", "find", "tell", "work", "call", "move", "got", "said", "made", "went", "gone", "knew", "took", "came",
        "saw", "let", "put", "feel", "keep", "try", "need", "love", "hate", "kill", "die", "fuck", "show", "stop"];
    const INTERJECTIONS = ["yeah", "yea", "oh", "uh", "ooh", "hey", "huh", "yo", "ha", "haha", "ah", "mm", "whoa", "okay",
        "ok", "hmm", "nah", "shh", "shht", "la"];

    const FUNCTION_WORDS = new Set([...ARTICLES, ...DETERMINERS, ...PREPOSITIONS, ...CONJUNCTIONS, ...PRONOUNS,
        ...AUXILIARIES, ...INTERJECTIONS]);

    return Object.freeze({
        ARTICLES, DETERMINERS, PREPOSITIONS, CONJUNCTIONS, FIRST_PERSON, SECOND_PERSON,
        PRONOUNS, AUXILIARIES, VERBS, INTERJECTIONS, FUNCTION_WORDS
    });
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Lexicon;
}
