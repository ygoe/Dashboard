/*! dashboard-witheditor.js v1.0.0-dev | @license MIT | ygoe.de */
/* iife-params(window, document, F) */
/* iife-args(window, document, Frontfire) */
/* build-dir(build) */
/* no-bundle-suffix */

// Copyright (c) 2022, Yves Goergen, https://ygoe.de
// All rights reserved.
//
// Redistribution and use in source and binary forms, with or without modification, are permitted
// provided that the following conditions are met:
//
// * Redistributions of source code must retain the above copyright notice, this list of conditions
//   and the following disclaimer.
// * Redistributions in binary form must reproduce the above copyright notice, this list of
//   conditions and the following disclaimer in the documentation and/or other materials provided
//   with the distribution.
//
// THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR
// IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND
// FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR
// CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
// CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
// SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
// THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR
// OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
// POSSIBILITY OF SUCH DAMAGE.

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
