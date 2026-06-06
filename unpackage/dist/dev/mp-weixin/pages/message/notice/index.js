"use strict";
const common_vendor = require("../../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      noticeList: []
    };
  },
  methods: {
    // 返回上一页
    goBack() {
      common_vendor.index.navigateBack();
    },
    // 处理通知
    handleNotice(item) {
      item.isNew = false;
      item.status = "已读";
      item.statusClass = "status-read";
      common_vendor.index.navigateTo({ url: `/pages/message/notice/noticeDetail?id=${item.id}` });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: !$data.noticeList.length
  }, !$data.noticeList.length ? {} : {
    b: common_vendor.f($data.noticeList, (item, index, i0) => {
      return common_vendor.e({
        a: common_vendor.t(item.title),
        b: common_vendor.t(item.time),
        c: common_vendor.t(item.content),
        d: common_vendor.t(item.status),
        e: common_vendor.n(item.statusClass),
        f: item.isNew
      }, item.isNew ? {} : {}, {
        g: index,
        h: common_vendor.o(($event) => $options.handleNotice(item), index)
      });
    })
  });
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-25f9394e"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../../.sourcemap/mp-weixin/pages/message/notice/index.js.map
