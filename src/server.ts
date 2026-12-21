// must be the first import: other modules read process.env when they load
import "dotenv/config"
import path from "path"

import express from "express"
import "reflect-metadata"
import {
  createExpressServer,
  RoutingControllersOptions,
} from "routing-controllers"
import { createRatingBackup } from "./scripts/routines/createRatingBackup"
import { myCurrentUserChecker } from "./utils/auth/myCurrentUserChecker"
import { addSocketServer } from "./utils/socket/addSocketServer"

require("express-async-errors")


const routingControllersOptions: RoutingControllersOptions = {
  cors: true,
  controllers: [path.join(__dirname + "/**/*Controller{.js,.ts}")],
  currentUserChecker: myCurrentUserChecker,
}

const app = createExpressServer(routingControllersOptions)

app.use("/public", express.static("./public"))

const httpServer = addSocketServer(app)

const port = +process.env.PORT || 8081
httpServer.listen(port, async () => {
  console.log(`server running on port ${port}`)

  createRatingBackup()
})
