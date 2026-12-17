migrate((app) => {
  const users = app.findCollectionByNameOrId("users");

  const players = new Collection({
    type: "base",
    name: "players",
    listRule: "",
    viewRule: "",
    createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
    updateRule: "@request.auth.id != '' && user = @request.auth.id",
    deleteRule: "@request.auth.id != '' && user = @request.auth.id",
    fields: [
      { name: "user", type: "relation", required: true, options: { collectionId: users.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 } },
      { name: "name", type: "text", required: true, options: { min: 1, max: 30 } },
      { name: "class", type: "text", options: { max: 30 } },
      { name: "level", type: "number" }, { name: "exp", type: "number" },
      { name: "gold", type: "number" }, { name: "gems", type: "number" },
      { name: "stats", type: "json" }, { name: "equipment", type: "json" },
      { name: "inventory", type: "json" }, { name: "quests", type: "json" },
      { name: "x", type: "number" }, { name: "z", type: "number" },
      { name: "guild", type: "text" }, { name: "playtime", type: "number" },
      { name: "online", type: "bool" }
    ]
  });
  app.save(players);

  const chat = new Collection({
    type: "base", name: "chat",
    listRule: "", viewRule: "",
    createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
    updateRule: null, deleteRule: null,
    fields: [
      { name: "user", type: "relation", required: true, options: { collectionId: users.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 } },
      { name: "name", type: "text", options: { max: 30 } },
      { name: "channel", type: "text", required: true, options: { max: 20 } },
      { name: "text", type: "text", required: true, options: { max: 1000 } },
      { name: "guild", type: "text", options: { max: 50 } }
    ]
  });
  app.save(chat);

  const guilds = new Collection({
    type: "base", name: "guilds",
    listRule: "", viewRule: "",
    createRule: "@request.auth.id != '' && @request.body.owner = @request.auth.id",
    updateRule: "@request.auth.id != '' && owner = @request.auth.id",
    deleteRule: "@request.auth.id != '' && owner = @request.auth.id",
    fields: [
      { name: "name", type: "text", required: true, options: { min: 2, max: 30 } },
      { name: "owner", type: "relation", required: true, options: { collectionId: users.id, cascadeDelete: false, minSelect: 1, maxSelect: 1 } },
      { name: "level", type: "number" }, { name: "notice", type: "text", options: { max: 500 } },
      { name: "members", type: "number" }
    ]
  });
  app.save(guilds);

  const logs = new Collection({
    type: "base", name: "admin_logs",
    listRule: "@request.auth.id != ''", viewRule: "@request.auth.id != ''",
    createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
    updateRule: null, deleteRule: null,
    fields: [
      { name: "user", type: "relation", required: true, options: { collectionId: users.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 } },
      { name: "action", type: "text", required: true, options: { max: 100 } },
      { name: "note", type: "text", options: { max: 1000 } }
    ]
  });
  app.save(logs);
}, (app) => {
  for (const name of ["admin_logs", "guilds", "chat", "players"]) {
    try { app.delete(app.findCollectionByNameOrId(name)); } catch (_) {}
  }
});
