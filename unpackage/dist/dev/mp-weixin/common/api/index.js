"use strict";
const common_vendor = require("../vendor.js");
const common_config_env = require("../config/env.js");
const common_api_mock = require("./mock.js");
const common_http_authRedirect = require("../http/authRedirect.js");
function appendLocalExchangeRequest(record) {
  try {
    const key = "contactExchangeRequestLocalList";
    const list = common_vendor.index.getStorageSync(key) || [];
    const next = Array.isArray(list) ? list.slice() : [];
    next.unshift(record);
    common_vendor.index.setStorageSync(key, next.slice(0, 100));
  } catch (e) {
    common_vendor.index.__f__("warn", "at common/api/index.js:13", "缓存联系方式交换请求失败", e);
  }
}
const api = {
  // 登录
  login(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:21", "🔧 Mock登录", params);
      return common_api_mock.mockApi.login(params);
    }
    return common_vendor.index.$u.http.post("/auth/login", params, {
      custom: { auth: false, catch: true }
    });
  },
  // 注册
  register(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:32", "🔧 Mock注册", params);
      return common_api_mock.mockApi.register(params);
    }
    return common_vendor.index.$u.http.post("/auth/register", params, {
      custom: { auth: false, catch: true }
    });
  },
  // 发送验证码
  sendCode(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:43", "🔧 Mock发送验证码", params);
      return common_api_mock.mockApi.sendCode(params);
    }
    return common_vendor.index.$u.http.post("/auth/send-code", params, {
      custom: { auth: false, catch: true }
    });
  },
  // 微信一键登录（小程序）
  wxLogin(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:54", "🔧 Mock微信一键登录", params);
      return common_api_mock.mockApi.wxLogin(params);
    }
    return common_vendor.index.$u.http.post("/auth/wx-login", params, {
      custom: { auth: false, catch: true }
    });
  },
  // 获取用户信息
  getUserProfile() {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:65", "🔧 Mock获取用户信息");
      return common_api_mock.mockApi.getUserProfile();
    }
    return common_vendor.index.$u.http.get("/user/profile", {
      custom: { auth: true }
    });
  },
  // 更新用户信息
  updateUserProfile(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:76", "🔧 Mock更新用户信息", params);
      return common_api_mock.mockApi.updateUserProfile(params);
    }
    return common_vendor.index.$u.http.put("/user/profile", params, {
      custom: { auth: true }
    });
  },
  // 查询认证状态
  getAuthStatus() {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:87", "🔧 Mock认证状态");
      return common_api_mock.mockApi.getAuthStatus();
    }
    return common_vendor.index.$u.http.get("/auth/status", {
      custom: { auth: true }
    });
  },
  // 学生邮箱认证（无需上传材料）
  verifyByEmail(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:98", "🔧 Mock学生邮箱认证", params);
      return common_api_mock.mockApi.verifyByEmail(params);
    }
    return common_vendor.index.$u.http.post("/auth/verify-email", params, {
      custom: { auth: true }
    });
  },
  // 提交身份认证（上传材料后）
  submitAuth(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:109", "🔧 Mock提交身份认证", params);
      return common_api_mock.mockApi.submitAuth(params);
    }
    return common_vendor.index.$u.http.post("/auth/verify", params, {
      custom: { auth: true }
    });
  },
  // 通用文件上传（用于认证材料 targetType=8）
  uploadFile({ filePath, targetType, isTemp = true }) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:120", "🔧 Mock上传文件", { filePath, targetType, isTemp });
      return common_api_mock.mockApi.uploadFile({ filePath, targetType, isTemp });
    }
    const token = common_vendor.index.getStorageSync("access-token") || "";
    return new Promise((resolve, reject) => {
      common_vendor.index.uploadFile({
        url: `${common_config_env.local.baseUrl}/common/upload/file?targetType=${encodeURIComponent(targetType)}&isTemp=${encodeURIComponent(isTemp)}`,
        filePath,
        name: "file",
        // 与普通请求保持一致：同时传 access-token + Bearer，避免后端按旧字段校验导致误401
        header: token ? {
          "access-token": token,
          Authorization: `Bearer ${token}`
        } : {},
        success: (res) => {
          try {
            if (res.statusCode === 401) {
              common_http_authRedirect.scheduleRelogin({ url: "/common/upload/file" }, "");
              reject(res);
              return;
            }
            const data = typeof res.data === "string" ? JSON.parse(res.data) : res.data;
            if (common_http_authRedirect.isUnauthorizedCode(data == null ? void 0 : data.code)) {
              common_http_authRedirect.scheduleRelogin({ url: "/common/upload/file" }, data == null ? void 0 : data.message);
              reject(data || res);
              return;
            }
            if ((data == null ? void 0 : data.code) === 200)
              resolve(data);
            else
              reject(data || res);
          } catch (e) {
            reject(e);
          }
        },
        fail: reject
      });
    });
  },
  // ==================== 项目相关 ====================
  // 创建项目
  createProject(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:165", "🔧 Mock创建项目", params);
      return common_api_mock.mockApi.createProject(params);
    }
    return common_vendor.index.$u.http.post("/project", params, {
      custom: { auth: true }
    });
  },
  // 获取项目列表
  getProjectList(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:176", "🔧 Mock项目列表", params);
      return common_api_mock.mockApi.getProjectList(params);
    }
    return common_vendor.index.$u.http.get("/project/list", {
      params,
      custom: { auth: true }
    });
  },
  // 获取我发布的项目列表（我发起的项目）
  getMyPublishedProjects(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:188", "🔧 Mock我发布的项目列表", params);
      return common_api_mock.mockApi.getMyPublishedProjects(params);
    }
    return common_vendor.index.$u.http.get("/project/my-published", {
      params,
      custom: { auth: true }
    });
  },
  // 根据用户ID获取其发布的项目列表（公开接口）
  getUserPublishedProjects(userId, params = {}) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:200", "🔧 Mock按用户获取发布项目", userId, params);
      return common_api_mock.mockApi.getUserPublishedProjects(userId, params);
    }
    return common_vendor.index.$u.http.get(`/project/user/${userId}/published`, {
      params,
      custom: { auth: false }
    });
  },
  // 获取项目详情
  getProjectDetail(projectId) {
    if (common_config_env.local.useMock) {
      return common_api_mock.mockApi.getProjectDetail(projectId);
    }
    return common_vendor.index.$u.http.get(`/project/${projectId}`, {
      custom: { auth: true }
    });
  },
  // 更新项目（我发布的项目编辑）
  updateProject(projectId, params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:222", "🔧 Mock更新项目", projectId, params);
      return common_api_mock.mockApi.updateProject(projectId, params);
    }
    return common_vendor.index.$u.http.put(`/project/${projectId}`, params, {
      custom: { auth: true }
    });
  },
  // 立即沟通（投递申请）
  applyProject(projectId, params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:233", "🔧 Mock投递项目", projectId, params);
      return common_api_mock.mockApi.applyProject(projectId, params);
    }
    return common_vendor.index.$u.http.post(`/project/${projectId}/apply`, params, {
      custom: { auth: true }
    });
  },
  // ==================== 人才相关 ====================
  // 获取我的人才卡片（用于复用个人简历）
  getMyTalentCard() {
    if (common_config_env.local.useMock) {
      return common_api_mock.mockApi.getMyTalentCard();
    }
    return common_vendor.index.$u.http.get("/talent/card/my", {
      custom: { auth: true }
    });
  },
  // 获取人才卡片列表
  getTalentList(params = { page: 1, size: 10 }) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:257", "🔧 Mock人才卡片列表", params);
      return common_api_mock.mockApi.getTalentList(params);
    }
    return common_vendor.index.$u.http.get("/talent/list", {
      params,
      custom: { auth: true }
    });
  },
  // 获取人才卡片详情
  getTalentCardDetail(cardId) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:269", "🔧 Mock人才卡片详情", cardId);
      return common_api_mock.mockApi.getTalentCardDetail(cardId);
    }
    return common_vendor.index.$u.http.get(`/talent/card/${cardId}`, {
      custom: { auth: true }
    });
  },
  // 创建/更新人才卡片
  upsertTalentCard(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:280", "🔧 Mock创建/更新人才卡片", params);
      return common_api_mock.mockApi.upsertTalentCard(params);
    }
    return common_vendor.index.$u.http.post("/talent/card", params, {
      custom: { auth: true }
    });
  },
  //发送邀请
  inviteTalent(params) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:291", "🔧 Mock邀请人才", params);
      return common_api_mock.mockApi.inviteTalent(params);
    }
    common_vendor.index.__f__("log", "at common/api/index.js:294", "🎯 发送邀请请求到端点:", "/talent/invite");
    common_vendor.index.__f__("log", "at common/api/index.js:295", "📋 请求参数:", params);
    return common_vendor.index.$u.http.post("/talent/invite", params, {
      custom: { auth: true }
    });
  },
  // ==================== 消息相关 ====================
  // 获取我发送的人才邀请
  getSentTalentInvitations(params = { page: 1, size: 10 }) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:305", "🔧 Mock我发送的人才邀请", params);
      return Promise.resolve({ code: 200, data: [] });
    }
    return common_vendor.index.$u.http.get("/talent/invitation/sent", {
      params,
      custom: { auth: true }
    });
  },
  // 获取我收到的邀请
  getReceivedTalentInvitations(params = { page: 1, size: 10 }) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:317", "🔧 Mock我收到的人才邀请", params);
      return Promise.resolve({ code: 200, data: [] });
    }
    return common_vendor.index.$u.http.get("/talent/invitation/received", {
      params,
      custom: { auth: true }
    });
  },
  // 获取【我申请过的项目】列表
  getMyApplications(params = { page: 1, size: 10 }) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:329", "🔧 Mock我投递过的项目", params);
      return Promise.resolve({ code: 200, data: [] });
    }
    return common_vendor.index.$u.http.get("/project/my-applications", {
      params,
      custom: { auth: true }
    });
  },
  // 获取【我收到的申请】列表（我是项目发布者）
  getMyReceivedApplications(params = { page: 1, size: 10 }) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:341", "🔧 Mock我收到的项目申请", params);
      return Promise.resolve({ code: 200, data: [] });
    }
    return common_vendor.index.$u.http.get("/project/my-received-applications", {
      params,
      custom: { auth: true }
    });
  },
  // ==================== 团队相关 ====================
  // 获取“我加入的项目”等（UI原型：我加入的项目）
  getMyTeams() {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:355", "🔧 Mock我的团队");
      return common_api_mock.mockApi.getMyTeams();
    }
    return common_vendor.index.$u.http.get("/team/my", {
      custom: { auth: true }
    });
  },
  // 获取消息会话列表（用于邀请/申请流转）
  getChatSessions(params = { page: 1, size: 50 }) {
    if (common_config_env.local.useMock) {
      return common_api_mock.mockApi.getChatSessions(params);
    }
    return common_vendor.index.$u.http.get("/chat/sessions", {
      params,
      custom: { auth: true }
    });
  },
  // 获取我投递过的项目（当前复用 /team/my，取 applying/invited）
  getMyAppliedProjects() {
    if (common_config_env.local.useMock) {
      return common_api_mock.mockApi.getMyAppliedProjects();
    }
    return common_vendor.index.$u.http.get("/team/my", {
      custom: { auth: true }
    });
  },
  // 请求交换联系方式
  async requestContactExchange(params) {
    var _a, _b;
    if (common_config_env.local.useMock) {
      const res2 = await common_api_mock.mockApi.requestContactExchange(params);
      if ((res2 == null ? void 0 : res2.code) === 200) {
        appendLocalExchangeRequest({
          exchangeId: ((_a = res2 == null ? void 0 : res2.data) == null ? void 0 : _a.exchangeId) || Date.now(),
          projectId: params == null ? void 0 : params.projectId,
          sessionId: params == null ? void 0 : params.sessionId,
          receiverId: params == null ? void 0 : params.receiverId,
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          status: 0
        });
      }
      return res2;
    }
    const res = await common_vendor.index.$u.http.post("/contact/exchange/request", params, {
      custom: { auth: true }
    });
    appendLocalExchangeRequest({
      exchangeId: ((_b = res == null ? void 0 : res.data) == null ? void 0 : _b.exchangeId) || Date.now(),
      projectId: params == null ? void 0 : params.projectId,
      sessionId: params == null ? void 0 : params.sessionId,
      receiverId: params == null ? void 0 : params.receiverId,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      status: 0
    });
    return res;
  },
  // ==================== 全局搜索 ====================
  // 全局搜索（项目、人才、帖子、用户）
  globalSearch(params = {}) {
    if (common_config_env.local.useMock) {
      common_vendor.index.__f__("log", "at common/api/index.js:415", "🔧 Mock全局搜索", params);
      return common_api_mock.mockApi.globalSearch(params);
    }
    return common_vendor.index.$u.http.get("/search", {
      params: {
        keyword: params.keyword || "",
        type: params.type || "",
        // project | talent | post | user，空则搜索全部
        sort: params.sort || "",
        page: params.page || 1,
        size: params.size || 10
      },
      custom: { auth: params.type ? true : false }
    });
  }
};
exports.api = api;
//# sourceMappingURL=../../../.sourcemap/mp-weixin/common/api/index.js.map
