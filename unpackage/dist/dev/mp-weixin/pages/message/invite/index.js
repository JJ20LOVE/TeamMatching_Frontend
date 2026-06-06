"use strict";
const common_vendor = require("../../../common/vendor.js");
const common_api_index = require("../../../common/api/index.js");
const _sfc_main = {
  data() {
    return {
      loading: false,
      // 组队邀请
      sentInviteList: [],
      // 我发送的
      receivedInviteList: [],
      // 我收到的
      // 加入申请 (交换请求)
      myExchangeRequestList: [],
      // 我发送的申请
      receivedExchangeRequestList: []
      // 我收到的申请
    };
  },
  onShow() {
    this.loadData();
  },
  methods: {
    // 统一加载数据
    async loadData() {
      try {
        const [sentRes, receivedRes] = await Promise.all([
          common_api_index.api.getSentTalentInvitations({ page: 1, size: 10 }),
          common_api_index.api.getReceivedTalentInvitations({ page: 1, size: 10 })
        ]);
        if (sentRes.code === 200) {
          common_vendor.index.__f__("log", "at pages/message/invite/index.vue:150", "✅ 我发送的邀请接口原始数据：", sentRes.data);
          this.sentInviteList = this.formatInviteData(sentRes.data || []);
        }
        if (receivedRes.code === 200) {
          this.receivedInviteList = this.formatInviteData(receivedRes.data || []);
        }
        const [myAppRes, receivedAppRes] = await Promise.all([
          common_api_index.api.getMyApplications({ page: 1, size: 10 }),
          common_api_index.api.getMyReceivedApplications({ page: 1, size: 10 })
        ]);
        if (myAppRes.code === 200) {
          this.myExchangeRequestList = this.formatRequestData(myAppRes.data || []);
        }
        if (receivedAppRes.code === 200) {
          this.receivedExchangeRequestList = this.formatRequestData(receivedAppRes.data || []);
        }
        if (sentRes.code === 200) {
          common_vendor.index.__f__("log", "at pages/message/invite/index.vue:173", "✅ 我发送的邀请接口原始数据：", sentRes.data);
          this.sentInviteList = this.formatInviteData(sentRes.data || [], "sent");
        }
      } catch (error) {
        common_vendor.index.__f__("error", "at pages/message/invite/index.vue:177", "加载消息数据失败", error);
        common_vendor.index.$u.toast("数据加载失败");
      }
    },
    mergeApplyList(localList, apiList) {
      const used = /* @__PURE__ */ new Set();
      const merged = [];
      [...localList, ...apiList].forEach((item) => {
        const key = `${item.projectId || ""}-${item.name || ""}`;
        if (used.has(key))
          return;
        used.add(key);
        merged.push(item);
      });
      return merged;
    },
    formatTime(value) {
      if (!value)
        return "";
      const d = new Date(value);
      if (Number.isNaN(d.getTime()))
        return String(value);
      const y = d.getFullYear();
      const m = `${d.getMonth() + 1}`.padStart(2, "0");
      const day = `${d.getDate()}`.padStart(2, "0");
      const hh = `${d.getHours()}`.padStart(2, "0");
      const mm = `${d.getMinutes()}`.padStart(2, "0");
      return `${y}-${m}-${day} ${hh}:${mm}`;
    },
    recruitStatusText(status) {
      const m = {
        communicating: "沟通中",
        offer: "已发出邀约",
        reject: "已拒绝"
      };
      return m[status] || "沟通中";
    },
    applyStatusText(status) {
      const m = {
        0: "待处理",
        1: "沟通中",
        2: "已通过",
        3: "已拒绝"
      };
      return m[status] != null ? m[status] : "沟通中";
    },
    // 格式化组队邀请数据 (100%匹配接口返回字段)
    formatInviteData(list, type) {
      return list.map((item) => {
        const baseData = {
          id: item.invitationId || item.id,
          // 优先使用接口返回的invitationId
          projectId: item.projectId || item.id,
          projectName: item.projectName || "未知项目",
          time: this.formatTime(item.sendTime) || "刚刚",
          // 接口返回的是sendTime
          status: this.inviteStatusText(item.status) || "待处理",
          isNew: !item.readStatus,
          // 接口返回readStatus: false表示未读
          talentCardId: item.talentCardId,
          // 保存人才卡片ID
          invitationMessage: item.invitationMessage,
          // 保存邀请附言
          contactInfo: item.contactInfo || ""
        };
        if (type === "sent") {
          return {
            ...baseData,
            // 被邀请人ID（你需要的字段）
            counterpartUserId: item.counterpartUserId,
            // 被邀请人姓名
            name: item.counterpartNickname || "未知用户",
            // 被邀请人头像
            avatar: item.counterpartAvatar || "/static/default-avatar.png",
            // 文案：邀请XXX加入项目
            content: item.invitationMessage || `邀请${item.counterpartNickname || "该用户"}加入 ${item.projectName || "项目"}`
          };
        } else {
          return {
            ...baseData,
            // 邀请人ID
            inviterUserId: item.counterpartUserId,
            // 邀请人姓名
            name: item.counterpartNickname || "未知用户",
            // 邀请人头像
            avatar: item.counterpartAvatar || "/static/default-avatar.png",
            // 文案：邀请您加入项目
            content: item.invitationMessage || `邀请您加入 ${item.projectName || "项目"}`
          };
        }
      });
    },
    // 组队邀请状态映射（100%匹配接口数字状态）
    inviteStatusText(status) {
      const statusMap = {
        0: "待处理",
        1: "已接受",
        2: "已拒绝",
        3: "已过期"
      };
      return statusMap[status] || "待处理";
    },
    // 格式化申请数据 (根据实际接口返回字段调整)
    formatRequestData(list) {
      return list.map((item) => ({
        id: item.id,
        projectId: item.projectId || item.id,
        avatar: item.avatar || "/static/default-avatar.png",
        name: item.name || item.projectName || "未知项目",
        time: item.time || item.createTime || "刚刚",
        content: item.content || `申请加入 ${item.projectName || "项目"}`,
        status: item.status || "待处理",
        isNew: item.isNew || false,
        contactInfo: item.contactInfo || ""
      }));
    },
    handleInvite(item) {
      common_vendor.index.__f__("log", "at pages/message/invite/index.vue:302", "点击卡片:", item);
      const payload = encodeURIComponent(JSON.stringify(item || {}));
      const targetProjectId = item.projectId || item.id;
      common_vendor.index.navigateTo({
        url: `/pages/message/invite/inviteDetail?projectId=${targetProjectId}&payload=${payload}`
      });
    }
  }
};
if (!Array) {
  const _component_Avatar = common_vendor.resolveComponent("Avatar");
  _component_Avatar();
}
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: $data.loading
  }, $data.loading ? {} : common_vendor.e({
    b: !$data.sentInviteList.length
  }, !$data.sentInviteList.length ? {} : {}, {
    c: common_vendor.f($data.sentInviteList, (item, index, i0) => {
      return common_vendor.e({
        a: "8501fd4a-0-" + i0,
        b: common_vendor.p({
          src: item.avatar,
          size: "44"
        }),
        c: common_vendor.t(item.name),
        d: common_vendor.t(item.time),
        e: common_vendor.t(item.content),
        f: common_vendor.t(item.status),
        g: item.isNew
      }, item.isNew ? {} : {}, {
        h: "si-" + (item.id || index),
        i: common_vendor.o(($event) => $options.handleInvite(item), "si-" + (item.id || index))
      });
    }),
    d: !$data.receivedInviteList.length
  }, !$data.receivedInviteList.length ? {} : {}, {
    e: common_vendor.f($data.receivedInviteList, (item, index, i0) => {
      return common_vendor.e({
        a: "8501fd4a-1-" + i0,
        b: common_vendor.p({
          src: item.avatar,
          size: "44"
        }),
        c: common_vendor.t(item.name),
        d: common_vendor.t(item.time),
        e: common_vendor.t(item.content),
        f: common_vendor.t(item.status),
        g: item.isNew
      }, item.isNew ? {} : {}, {
        h: "ri-" + (item.id || index),
        i: common_vendor.o(($event) => $options.handleInvite(item), "ri-" + (item.id || index))
      });
    }),
    f: !$data.myExchangeRequestList.length
  }, !$data.myExchangeRequestList.length ? {} : {}, {
    g: common_vendor.f($data.myExchangeRequestList, (item, index, i0) => {
      return {
        a: "8501fd4a-2-" + i0,
        b: common_vendor.p({
          src: item.avatar,
          size: "44"
        }),
        c: common_vendor.t(item.name),
        d: common_vendor.t(item.time),
        e: common_vendor.t(item.content),
        f: common_vendor.t(item.status),
        g: "me-" + (item.id || index),
        h: common_vendor.o(($event) => $options.handleInvite(item), "me-" + (item.id || index))
      };
    }),
    h: !$data.receivedExchangeRequestList.length
  }, !$data.receivedExchangeRequestList.length ? {} : {}, {
    i: common_vendor.f($data.receivedExchangeRequestList, (item, index, i0) => {
      return common_vendor.e({
        a: "8501fd4a-3-" + i0,
        b: common_vendor.p({
          src: item.avatar,
          size: "44"
        }),
        c: common_vendor.t(item.name),
        d: common_vendor.t(item.time),
        e: common_vendor.t(item.content),
        f: common_vendor.t(item.status),
        g: item.isNew
      }, item.isNew ? {} : {}, {
        h: "re-" + (item.id || index),
        i: common_vendor.o(($event) => $options.handleInvite(item), "re-" + (item.id || index))
      });
    })
  }));
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-8501fd4a"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../../.sourcemap/mp-weixin/pages/message/invite/index.js.map
