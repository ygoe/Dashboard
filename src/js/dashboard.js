/*! dashboard.js v1.0.0-dev | @license MIT | ygoe.de */
/* iife-params(window, document) */
/* iife-args(window, document) */
/* build-dir(build) */
/* no-bundle-suffix */

// Copyright (c) 2021-2026, Yves Goergen, https://ygoe.de
// Released under the MIT License, see the LICENSE file for the full text.

// Dashboard with item type plugins
import "./dashboard/dashboard";
import "./dashboard/dashboard-gauge";
import "./dashboard/dashboard-heatmap";
import "./dashboard/dashboard-horizontal";
import "./dashboard/dashboard-image";
import "./dashboard/dashboard-map";
import "./dashboard/dashboard-piechart";
import "./dashboard/dashboard-plot";
import "./dashboard/dashboard-symbol";
import "./dashboard/dashboard-text";
import "./dashboard/dashboard-value";
import "./dashboard/dashboard-vertical";

// Graphic elements used in the dashboard
import "./util/timeformat";
import "./util/timeinterval";
import "./util/graphictools";
import "./components/symbolgraphic";
import "./components/gauge";
import "./components/plot";
import "./components/piechart";
import "./components/heatmap";

// Data
import "./data/rmp1datamanager";
import "./data/rmp2datamanager";
