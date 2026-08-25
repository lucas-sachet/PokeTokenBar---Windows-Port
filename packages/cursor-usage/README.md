# @poketokenbar/cursor-usage

Windows Cursor 3.17.8 billed-usage adapter. Isolated from the Swift app.

Does not log access tokens. SQLite is opened read-only and only `ItemTable.cursorAuth/accessToken` is read.
