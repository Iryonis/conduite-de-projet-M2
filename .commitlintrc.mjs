export default {
  parserPreset: {
    parserOpts: {
      // capture : type (fix|feature|test), numéro d'issue (chiffres), puis le message
      headerPattern: /^\[(fix|feature|test)\]\[I(\d+)\]\s(.+)$/,
      headerCorrespondence: ["type", "issue", "message"],
    },
  },
  plugins: [
    {
      rules: {
        "header-format": ({ type, issue, message }) =>
          type && issue && message
            ? [true, ""]
            : [
                false,
                "Format incorrect. Le message de commit doit commencer par [fix|feature|test][I<n>] suivi d'un espace et du message.\nExemple valide : [fix][I15] Correction du bug de login",
              ],
      },
    },
  ],
  rules: {
    "header-format": [2, "always"],
  },
};
