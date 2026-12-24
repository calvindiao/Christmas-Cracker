// 占位页，由负责这一页的人替换
export default {
  mount(root, ctx) {
    root.innerHTML = '<h1 class="title">抽一张圣诞邮票</h1><p class="sub">这一页正在制作</p><p style="text-align:center;margin-top:40cqh"><button class="btn" type="button">下一页</button></p>';
    root.querySelector('.btn').onclick = () => ctx.next();
  },
  enter() {}, leave() {}, preload() {},
};
