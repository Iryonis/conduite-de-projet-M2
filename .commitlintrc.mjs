export default {
  parserPreset: {
    parserOpts: {
      // capture : type (fix|feature|test|doc) puis le message
      headerPattern: /^\[(fix|feature|test|doc)\]\s(.+)$/,
      headerCorrespondence: ["type", "message"],
    },
  },
  plugins: [
    {
      rules: {
        "header-format": ({ type, message }) =>
          type && message
            ? [true, ""]
            : [
                false,
                "Format incorrect. Le message de commit doit commencer par [fix|feature|test|doc] suivi d'un espace et du message.\nExemple valide : [fix] Correction du bug de login",
              ],
      },
    },
  ],
  rules: {
    "header-format": [2, "always"],
  },
};
