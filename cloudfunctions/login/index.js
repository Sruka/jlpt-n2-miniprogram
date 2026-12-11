// 云函数 login：返回当前调用者的 openid / appid（登录标识，不做鉴权之外的事）。
// 部署：在开发者工具里右键 cloudfunctions/login →「上传并部署：云端安装依赖」。
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  return {
    openid: wxContext.OPENID,
    appid: wxContext.APPID
  };
};
