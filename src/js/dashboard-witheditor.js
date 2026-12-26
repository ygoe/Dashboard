/*! dashboard-witheditor.js v1.0.0-dev | @license MIT | ygoe.de */
/* iife-params(window, document, F) */
/* iife-args(window, document, Frontfire) */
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

// Dashboard editor with item type plugins
import "./dashboard-editor/dashboard-editor";
import "./dashboard-editor/dashboard-editor-gauge";
import "./dashboard-editor/dashboard-editor-heatmap";
import "./dashboard-editor/dashboard-editor-horizontal";
import "./dashboard-editor/dashboard-editor-image";
import "./dashboard-editor/dashboard-editor-map";
import "./dashboard-editor/dashboard-editor-piechart";
import "./dashboard-editor/dashboard-editor-plot";
import "./dashboard-editor/dashboard-editor-symbol";
import "./dashboard-editor/dashboard-editor-text";
import "./dashboard-editor/dashboard-editor-value";
import "./dashboard-editor/dashboard-editor-vertical";
